package com.kevinjose.smsforwarder.receivers

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import com.kevinjose.smsforwarder.services.SmsForwarderService

class BootReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action in listOf(
                Intent.ACTION_BOOT_COMPLETED,
                "android.intent.action.QUICKBOOT_POWERON",
                "com.htc.intent.action.QUICKBOOT_POWERON"
            )
        ) {
            // Check if service should auto-start (read from SharedPreferences)
            val prefs = context.getSharedPreferences("sms_forwarder", Context.MODE_PRIVATE)
            val autoStart = prefs.getBoolean("service_enabled", false)

            if (autoStart) {
                val serviceIntent = Intent(context, SmsForwarderService::class.java)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(serviceIntent)
                } else {
                    context.startService(serviceIntent)
                }
            }
        }
    }
}
