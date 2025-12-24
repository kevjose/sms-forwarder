package com.kevinjose.smsforwarder.services

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.telephony.SmsManager
import android.util.Log
import androidx.core.app.NotificationCompat
import com.kevinjose.smsforwarder.MainActivity
import com.kevinjose.smsforwarder.R
import java.time.Instant
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

class SmsForwarderService : Service() {

    private var wakeLock: PowerManager.WakeLock? = null
    private lateinit var rulesManager: RulesManager

    companion object {
        private const val TAG = "SmsForwarderService"
        const val CHANNEL_ID = "sms_forwarder_channel"
        const val NOTIFICATION_ID = 1

        const val ACTION_PROCESS_SMS = "com.kevinjose.smsforwarder.ACTION_PROCESS_SMS"
        const val EXTRA_SENDER = "sender"
        const val EXTRA_BODY = "body"
        const val EXTRA_TIMESTAMP = "timestamp"

        var isRunning = false
        var startedAt: String? = null

        // Deduplication: Track processed SMS to prevent duplicates
        // Key: hash of sender+body+timestamp, Value: processing timestamp
        // CRITICAL: This ensures SMS is forwarded AT MOST ONCE
        private val processedSmsCache = ConcurrentHashMap<String, Long>()
        private const val CACHE_EXPIRY_MS = 60000L // 1 minute expiry
        private const val MAX_CACHE_SIZE = 100
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        acquireWakeLock()
        rulesManager = RulesManager(applicationContext)
        Log.d(TAG, "Service created")
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Log.d(TAG, "onStartCommand: action=${intent?.action}")

        // Always ensure we're running as foreground
        if (!isRunning) {
            isRunning = true
            startedAt = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                Instant.now().toString()
            } else {
                System.currentTimeMillis().toString()
            }
            val notification = buildNotification("Monitoring incoming messages")
            startForeground(NOTIFICATION_ID, notification)
        }

        // Handle SMS processing
        if (intent?.action == ACTION_PROCESS_SMS) {
            val sender = intent.getStringExtra(EXTRA_SENDER)
            val body = intent.getStringExtra(EXTRA_BODY)
            val timestamp = intent.getLongExtra(EXTRA_TIMESTAMP, System.currentTimeMillis())

            if (sender != null && body != null) {
                // CRITICAL: Check for duplicates before processing
                if (isDuplicate(sender, body, timestamp)) {
                    Log.w(TAG, "DUPLICATE SMS DETECTED - Skipping to prevent double send")
                    return START_STICKY
                }
                processSms(sender, body, timestamp)
            }
        }

        return START_STICKY // Restart if killed
    }

    /**
     * Check if this SMS has already been processed.
     * Uses a hash of sender+body+timestamp to identify duplicates.
     *
     * CRITICAL: This is a safety measure to ensure SMS is NEVER sent twice.
     */
    private fun isDuplicate(sender: String, body: String, timestamp: Long): Boolean {
        // Clean up expired entries first
        cleanupCache()

        // Create a unique hash for this SMS
        val smsHash = "${sender}_${body.hashCode()}_$timestamp"

        // Check if already processed
        val existingTimestamp = processedSmsCache[smsHash]
        if (existingTimestamp != null) {
            Log.w(TAG, "SMS already processed at $existingTimestamp, hash: $smsHash")
            return true
        }

        // Mark as processed BEFORE actually processing
        // This ensures even if processing fails, we won't retry
        processedSmsCache[smsHash] = System.currentTimeMillis()
        Log.d(TAG, "SMS marked as processed, hash: $smsHash, cache size: ${processedSmsCache.size}")

        return false
    }

    /**
     * Remove expired entries from the cache to prevent memory leaks
     */
    private fun cleanupCache() {
        val now = System.currentTimeMillis()
        val expiredKeys = processedSmsCache.entries
            .filter { now - it.value > CACHE_EXPIRY_MS }
            .map { it.key }

        expiredKeys.forEach { processedSmsCache.remove(it) }

        // Also enforce max size by removing oldest entries
        if (processedSmsCache.size > MAX_CACHE_SIZE) {
            val oldestEntries = processedSmsCache.entries
                .sortedBy { it.value }
                .take(processedSmsCache.size - MAX_CACHE_SIZE)
            oldestEntries.forEach { processedSmsCache.remove(it.key) }
        }
    }

    private fun processSms(sender: String, body: String, timestamp: Long) {
        Log.d(TAG, "Processing SMS from: $sender")

        val matchedRule = rulesManager.matchRules(sender, body)

        if (matchedRule != null) {
            Log.d(TAG, "Matched rule: ${matchedRule.name}, forwarding to ${matchedRule.recipients.size} recipients")
            forwardSms(sender, body, timestamp, matchedRule)
        } else {
            Log.d(TAG, "No matching rule found")
            // Log as no match
            rulesManager.addPendingLog(ForwardLog(
                id = UUID.randomUUID().toString(),
                originalSender = sender,
                messageBody = body,
                receivedAt = timestamp,
                matchedRuleId = null,
                matchedRuleName = null,
                forwardedTo = emptyList(),
                status = "no_match"
            ))
        }
    }

    /**
     * Forward SMS to recipients.
     *
     * CRITICAL: This method sends SMS EXACTLY ONCE per recipient.
     * There is NO retry logic. If sending fails, it's logged as failed and we move on.
     */
    private fun forwardSms(sender: String, body: String, timestamp: Long, rule: Rule) {
        // Apply redactions BEFORE formatting
        val redactedBody = if (rule.redactionPatterns.isNotEmpty()) {
            rulesManager.applyRedactions(body, rule.redactionPatterns)
        } else {
            body
        }

        val formattedMessage = "[From: $sender]\n$redactedBody"
        val forwardedTo = mutableListOf<String>()
        var allSuccess = true

        val smsManager = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            getSystemService(SmsManager::class.java)
        } else {
            @Suppress("DEPRECATION")
            SmsManager.getDefault()
        }

        for (recipient in rule.recipients) {
            // CRITICAL: Each recipient gets EXACTLY ONE send attempt
            // NO RETRY on failure
            try {
                Log.d(TAG, "Sending SMS to: $recipient (ONE ATTEMPT ONLY)")

                // Handle long messages
                val parts = smsManager.divideMessage(formattedMessage)
                if (parts.size > 1) {
                    smsManager.sendMultipartTextMessage(recipient, null, parts, null, null)
                } else {
                    smsManager.sendTextMessage(recipient, null, formattedMessage, null, null)
                }

                forwardedTo.add(recipient)
                Log.d(TAG, "SMS sent to: $recipient (success)")
            } catch (e: Exception) {
                // Log failure but DO NOT RETRY
                Log.e(TAG, "FAILED to send SMS to $recipient: ${e.message} (NO RETRY)")
                allSuccess = false
            }
        }

        // Update notification
        updateNotification("Last forwarded: ${sender.takeLast(4)}")

        // Log the result (success or failure, no retry either way)
        rulesManager.addPendingLog(ForwardLog(
            id = UUID.randomUUID().toString(),
            originalSender = sender,
            messageBody = body,
            receivedAt = timestamp,
            matchedRuleId = rule.id,
            matchedRuleName = rule.name,
            forwardedTo = forwardedTo,
            status = if (allSuccess && forwardedTo.isNotEmpty()) "forwarded" else "failed"
        ))

        Log.d(TAG, "SMS forwarding complete. Success: $allSuccess, Recipients: ${forwardedTo.size}/${rule.recipients.size}")
    }

    override fun onDestroy() {
        super.onDestroy()
        isRunning = false
        startedAt = null
        releaseWakeLock()
        Log.d(TAG, "Service destroyed")
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onTaskRemoved(rootIntent: Intent?) {
        super.onTaskRemoved(rootIntent)
        Log.d(TAG, "Task removed, restarting service")
        // Restart service when app is killed
        val restartIntent = Intent(applicationContext, SmsForwarderService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(restartIntent)
        } else {
            startService(restartIntent)
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "SMS Forwarder Service",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Keeps the SMS forwarder running in the background"
                setShowBadge(false)
            }

            val notificationManager = getSystemService(NotificationManager::class.java)
            notificationManager.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(contentText: String): Notification {
        val pendingIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("SMS Forwarder Active")
            .setContentText(contentText)
            .setSmallIcon(R.drawable.ic_stat_sms)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()
    }

    private fun acquireWakeLock() {
        val powerManager = getSystemService(POWER_SERVICE) as PowerManager
        wakeLock = powerManager.newWakeLock(
            PowerManager.PARTIAL_WAKE_LOCK,
            "SmsForwarder::ServiceWakeLock"
        )
        wakeLock?.acquire()
        Log.d(TAG, "Wake lock acquired")
    }

    private fun releaseWakeLock() {
        wakeLock?.let {
            if (it.isHeld) {
                it.release()
                Log.d(TAG, "Wake lock released")
            }
        }
    }

    fun updateNotification(message: String) {
        val notification = buildNotification(message)
        val notificationManager = getSystemService(NotificationManager::class.java)
        notificationManager.notify(NOTIFICATION_ID, notification)
    }
}
