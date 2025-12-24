# SMS Forwarder

A Capacitor + React + TypeScript + MUI Android application that monitors incoming SMS messages, applies user-defined rules, and forwards matching messages to specified recipients.

## Features

- **Custom Rules Engine**: Create multiple forwarding rules with conditions
- **Partial Matching**: Match sender or message body with contains, starts with, ends with, or equals operators
- **Multiple Recipients**: Forward matching messages to one or more phone numbers
- **Background Operation**: App runs in background with foreground service
- **Works When Locked**: Continues forwarding even when phone is locked
- **Auto-start on Boot**: Automatically starts after device reboot
- **Comprehensive Logging**: Tracks all messages with metadata
- **Guaranteed Single Delivery**: SMS is sent exactly once with no retry mechanism

---

## Architecture Overview

### High-Level Architecture

```mermaid
graph TB
    subgraph "Android System"
        SMS[Incoming SMS]
        BC[SMS_RECEIVED Broadcast]
    end

    subgraph "Native Layer (Kotlin)"
        SR[SmsReceiver<br/>BroadcastReceiver]
        SFS[SmsForwarderService<br/>Foreground Service]
        RM[RulesManager]
        SP[(SharedPreferences<br/>Rules + Pending Logs)]
    end

    subgraph "Bridge Layer"
        CP[SmsForwarderPlugin<br/>Capacitor Plugin]
    end

    subgraph "React Layer (TypeScript)"
        RQ[React Query]
        DB[(SQLite Database<br/>Rules + Logs)]
        UI[React UI Components]
    end

    SMS --> BC
    BC --> SR
    SR --> SFS
    SFS --> RM
    RM --> SP
    SFS -->|Send SMS| Android[Android SMS API]

    CP <-->|Sync Rules| SP
    CP <-->|Sync Logs| SP

    UI --> RQ
    RQ --> DB
    RQ <-->|Native Calls| CP
```

### Component Responsibilities

| Component | Layer | Responsibility |
|-----------|-------|----------------|
| `SmsReceiver` | Native | Receives SMS broadcasts from Android |
| `SmsForwarderService` | Native | Processes SMS, matches rules, forwards messages |
| `RulesManager` | Native | Stores/retrieves rules, performs matching logic |
| `SmsForwarderPlugin` | Bridge | Exposes native functionality to React |
| React Hooks | React | UI state management, data persistence |
| SQLite Database | React | Persistent storage for rules and logs |

---

## SMS Processing Flow

### Complete Message Flow

```mermaid
sequenceDiagram
    participant Android as Android System
    participant SR as SmsReceiver
    participant SFS as SmsForwarderService
    participant RM as RulesManager
    participant SMS as SMS API
    participant Plugin as Capacitor Plugin
    participant React as React Layer

    Android->>SR: SMS_RECEIVED Broadcast
    SR->>SR: Extract sender, body, timestamp
    SR->>SFS: Intent (ACTION_PROCESS_SMS)

    SFS->>SFS: isDuplicate() check
    alt Is Duplicate
        SFS-->>SFS: Skip processing (return)
    else Not Duplicate
        SFS->>SFS: Mark as processed in cache
        SFS->>RM: matchRules(sender, body)
        RM->>RM: Load rules from SharedPreferences
        RM->>RM: Evaluate conditions
        RM-->>SFS: Matched Rule (or null)

        alt Rule Matched
            loop For each recipient
                SFS->>SMS: sendTextMessage() [ONE ATTEMPT]
                SMS-->>SFS: Success/Failure
            end
        end

        SFS->>RM: addPendingLog()
        RM->>RM: Save to SharedPreferences
    end

    Note over React: When app is open
    React->>Plugin: getPendingLogs()
    Plugin->>RM: Read pending logs
    RM-->>Plugin: Logs JSON
    Plugin-->>React: Logs
    React->>React: Save to SQLite
    React->>Plugin: clearPendingLogs()
```

### App State Scenarios

```mermaid
graph LR
    subgraph "App in Foreground"
        A1[SMS Received] --> A2[Service Processes]
        A2 --> A3[SMS Forwarded]
        A3 --> A4[React Syncs Logs]
        A4 --> A5[UI Updated]
    end

    subgraph "App in Background"
        B1[SMS Received] --> B2[Service Processes]
        B2 --> B3[SMS Forwarded]
        B3 --> B4[Logs Stored in SharedPrefs]
    end

    subgraph "App Killed"
        C1[SMS Received] --> C2[Service Processes]
        C2 --> C3[SMS Forwarded]
        C3 --> C4[Logs Stored in SharedPrefs]
        C4 -.->|Next App Open| C5[React Syncs Logs]
    end
```

---

## Rules Engine

### Rule Matching Flow

```mermaid
flowchart TD
    START[Incoming SMS] --> LOAD[Load Enabled Rules]
    LOAD --> LOOP{For Each Rule}

    LOOP --> CHECK{Check Conditions}

    CHECK --> |AND Logic| AND{All Conditions<br/>Match?}
    CHECK --> |OR Logic| OR{Any Condition<br/>Matches?}

    AND --> |Yes| MATCH[Rule Matched!]
    AND --> |No| NEXT[Next Rule]

    OR --> |Yes| MATCH
    OR --> |No| NEXT

    NEXT --> LOOP
    LOOP --> |No More Rules| NOMATCH[No Match - Skip]

    MATCH --> FORWARD[Forward to Recipients]
    FORWARD --> LOG1[Log as 'forwarded']
    NOMATCH --> LOG2[Log as 'skipped']
```

### Condition Evaluation

Each condition evaluates a field (sender or body) against a pattern:

| Operator | Description | Example |
|----------|-------------|---------|
| `contains` | Field contains the value | Sender contains "HDFC" matches "VM-HDFCBANK" |
| `startsWith` | Field starts with the value | Body starts with "OTP" matches "OTP is 123456" |
| `endsWith` | Field ends with the value | Sender ends with "Bank" matches "ICICIBank" |
| `equals` | Field exactly equals the value | Sender equals "+1234567890" |

**Note**: Matching is case-insensitive by default. Enable "Case Sensitive" for exact case matching.

### Rule Data Model

```mermaid
erDiagram
    RULE {
        string id PK
        string name
        boolean enabled
        string conditionLogic "AND or OR"
        string[] recipients
        datetime createdAt
        datetime updatedAt
        int matchCount
    }

    CONDITION {
        string id PK
        string field "sender or body"
        string operator "contains, startsWith, endsWith, equals"
        string value
        boolean caseSensitive
    }

    LOG {
        string id PK
        string originalSender
        string messageBody
        datetime receivedAt
        string matchedRuleId FK
        string matchedRuleName
        json forwardedTo
        string status "forwarded, failed, skipped"
    }

    RULE ||--o{ CONDITION : has
    RULE ||--o{ LOG : triggers
```

---

## Safety Guarantees

### Single Delivery Guarantee

The app is designed to ensure SMS is **never sent more than once**, which is critical for use cases like OTP forwarding.

```mermaid
flowchart TD
    subgraph "Safety Layer 1: Single Source"
        S1[Only Native Service Sends SMS]
        S2[React Layer NEVER Sends SMS]
        S1 --> S2
    end

    subgraph "Safety Layer 2: Deduplication"
        D1[Hash: sender + body + timestamp]
        D2[Check processedSmsCache]
        D3{Already Processed?}
        D1 --> D2 --> D3
        D3 -->|Yes| D4[REJECT - Skip Processing]
        D3 -->|No| D5[Mark as Processed]
        D5 --> D6[Continue to Forward]
    end

    subgraph "Safety Layer 3: No Retry"
        N1[sendTextMessage Called]
        N2{Success?}
        N1 --> N2
        N2 -->|Yes| N3[Log as 'forwarded']
        N2 -->|No| N4[Log as 'failed']
        N4 --> N5[NO RETRY - Move On]
    end
```

### Deduplication Cache

```kotlin
// In SmsForwarderService.kt
private val processedSmsCache = ConcurrentHashMap<String, Long>()
private const val CACHE_EXPIRY_MS = 60000L // 1 minute
private const val MAX_CACHE_SIZE = 100

// SMS is marked as processed BEFORE sending
// This ensures even if sending fails, we won't retry
```

---

## Data Synchronization

### Dual Storage Architecture

The app uses two storage systems for reliability:

```mermaid
graph TB
    subgraph "Native Storage (SharedPreferences)"
        NR[Rules JSON]
        NL[Pending Logs JSON]
    end

    subgraph "React Storage (SQLite)"
        SR[Rules Table]
        SL[Logs Table]
    end

    subgraph "Sync Operations"
        S1[Rule Created/Updated in React]
        S2[syncRulesToNative]
        S3[App Opens or SMS Received]
        S4[syncPendingLogs]
    end

    S1 --> SR
    S1 --> S2
    S2 --> NR

    NL --> S4
    S4 --> SL
    S3 --> S4
```

### Why Dual Storage?

| Storage | Purpose | When Used |
|---------|---------|-----------|
| SharedPreferences | Native service access | When app is killed, service reads rules directly |
| SQLite | UI display, complex queries | When app is open, for logs display and filtering |

---

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **UI Framework**: Material UI 6 (Linear-inspired theme)
- **State Management**: React Query (TanStack Query)
- **Database**: SQLite (via @capacitor-community/sqlite)
- **Mobile Framework**: Capacitor 7
- **Native Code**: Kotlin

## Project Structure

```
sms-forwarder/
├── src/                          # React app source
│   ├── components/               # UI components
│   │   ├── layout/              # App layout, navigation
│   │   ├── dashboard/           # Dashboard widgets
│   │   ├── rules/               # Rule management UI
│   │   └── logs/                # Log display components
│   ├── hooks/                    # React Query hooks
│   │   ├── useRules.ts          # Rule CRUD + sync to native
│   │   ├── useLogs.ts           # Log queries
│   │   ├── usePermissions.ts    # Permission management
│   │   ├── useSmsService.ts     # Service control
│   │   └── useSmsForwarding.ts  # Log sync from native
│   ├── pages/                    # App screens
│   ├── plugins/                  # Capacitor plugin definitions
│   ├── services/                 # Database & rules engine
│   ├── theme/                    # MUI theme
│   └── types/                    # TypeScript types
├── android/                      # Android native code
│   └── app/src/main/java/com/kevinjose/smsforwarder/
│       ├── plugins/
│       │   └── SmsForwarderPlugin.kt    # Capacitor bridge
│       ├── services/
│       │   ├── SmsForwarderService.kt   # Foreground service
│       │   └── RulesManager.kt          # Native rule storage
│       └── receivers/
│           ├── SmsReceiver.kt           # SMS broadcast receiver
│           └── BootReceiver.kt          # Boot completed receiver
└── package.json
```

---

## Prerequisites

- Node.js 20.19+ or 22.12+
- Android Studio (for building APK)
- Android SDK with API 24+
- Java 21+

## Development Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Build the web app**:
   ```bash
   npm run build
   ```

3. **Sync with Android**:
   ```bash
   npx cap sync android
   ```

4. **Open in Android Studio**:
   ```bash
   npx cap open android
   ```

5. **Build and run**:
   - Connect an Android device or start an emulator
   - Click "Run" in Android Studio

## Building APK

### Debug Build
```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```
APK location: `android/app/build/outputs/apk/debug/app-debug.apk`

### Release Build
1. Configure signing in `android/app/build.gradle`
2. In Android Studio: **Build > Generate Signed Bundle / APK**

---

## Permissions Required

| Permission | Purpose |
|------------|---------|
| `RECEIVE_SMS` | Intercept incoming SMS messages |
| `SEND_SMS` | Forward messages to recipients |
| `READ_SMS` | Access message content |
| `READ_PHONE_STATE` | Phone state access |
| `FOREGROUND_SERVICE` | Run background service |
| `FOREGROUND_SERVICE_SPECIAL_USE` | Android 14+ requirement |
| `RECEIVE_BOOT_COMPLETED` | Auto-start on device boot |
| `POST_NOTIFICATIONS` | Show service notification (Android 13+) |
| `WAKE_LOCK` | Prevent sleep during processing |

---

## Usage

1. **Grant Permissions**: Open the app and grant all requested permissions
2. **Disable Battery Optimization**: Go to Settings and disable battery optimization for reliable background operation
3. **Create Rules**: Navigate to Rules and create forwarding rules
4. **Start Service**: Toggle the service ON from the Dashboard
5. **Monitor**: View logs to see forwarded messages

## Rule Configuration

Each rule consists of:
- **Name**: Descriptive name for the rule
- **Conditions**: One or more conditions to match
  - **Field**: Sender or Message Body
  - **Operator**: Contains, Starts with, Ends with, Equals
  - **Value**: Text to match
  - **Case Sensitive**: Toggle for case-sensitive matching
- **Logic**: AND (all conditions) or OR (any condition)
- **Recipients**: Phone numbers to forward to

### Example Rules

| Use Case | Sender Condition | Recipients |
|----------|------------------|------------|
| Bank OTPs | Sender contains "HDFC" | +1234567890 |
| Delivery Updates | Body contains "delivered" | +1234567890, +0987654321 |
| Specific Sender | Sender equals "VM-AMAZON" | +1234567890 |

## Message Format

Forwarded messages include the original sender:
```
[From: VM-HDFCBK]
Your OTP is 123456. Valid for 10 minutes.
```

---

## Known Limitations

- **Android Only**: This app is designed for Android
- **Sideload Only**: Not intended for Google Play Store (SMS permissions require approval)
- **Android 14+**: Users must manually enable "Allow restricted settings" for SMS permissions

## Troubleshooting

### Service stops after a while
- Disable battery optimization for the app
- On Xiaomi/Samsung, configure additional battery settings
- Check that the notification is showing

### SMS not being received
- Ensure RECEIVE_SMS permission is granted
- On Android 14+, enable "Allow restricted settings":
  1. Go to Settings > Apps > SMS Forwarder
  2. Tap the 3-dot menu > "Allow restricted settings"

### Messages not forwarding
- Check that rules are enabled
- Verify recipient phone numbers are correct (include country code)
- Check logs for errors
- Ensure the service is running (notification visible)

### Logs not appearing
- Open the app to sync pending logs from native storage
- Check that the database initialized successfully

---

## License

MIT
