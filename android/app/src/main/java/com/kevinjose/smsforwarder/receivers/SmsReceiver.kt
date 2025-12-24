package com.kevinjose.smsforwarder.receivers

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Telephony
import android.telephony.SmsMessage
import android.util.Log
import com.kevinjose.smsforwarder.plugins.SmsForwarderPlugin
import com.kevinjose.smsforwarder.services.SmsForwarderService

class SmsReceiver : BroadcastReceiver() {

    companion object {
        private const val TAG = "SmsReceiver"
    }

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return

        Log.d(TAG, "SMS received broadcast")

        val messages = extractMessages(intent)
        if (messages.isEmpty()) {
            Log.d(TAG, "No messages extracted")
            return
        }

        // Combine message parts (for multi-part SMS)
        val sender = messages.first().originatingAddress ?: return
        val body = messages.joinToString("") { it.messageBody ?: "" }
        val timestamp = messages.first().timestampMillis

        Log.d(TAG, "SMS from: $sender, body length: ${body.length}")

        // Try to notify the Capacitor plugin (works when app is in foreground)
        try {
            SmsForwarderPlugin.notifyIncomingSms(sender, body, timestamp)
        } catch (e: Exception) {
            Log.d(TAG, "Plugin notification failed (app may be killed): ${e.message}")
        }

        // Always send to service for processing (works even when app is killed)
        val serviceIntent = Intent(context, SmsForwarderService::class.java).apply {
            action = SmsForwarderService.ACTION_PROCESS_SMS
            putExtra(SmsForwarderService.EXTRA_SENDER, sender)
            putExtra(SmsForwarderService.EXTRA_BODY, body)
            putExtra(SmsForwarderService.EXTRA_TIMESTAMP, timestamp)
        }

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(serviceIntent)
            } else {
                context.startService(serviceIntent)
            }
            Log.d(TAG, "SMS sent to service for processing")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to start service: ${e.message}")
        }
    }

    private fun extractMessages(intent: Intent): List<SmsMessage> {
        val pdus = intent.extras?.get("pdus") as? Array<*> ?: return emptyList()
        val format = intent.extras?.getString("format")

        return pdus.mapNotNull { pdu ->
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                SmsMessage.createFromPdu(pdu as ByteArray, format)
            } else {
                @Suppress("DEPRECATION")
                SmsMessage.createFromPdu(pdu as ByteArray)
            }
        }
    }
}
