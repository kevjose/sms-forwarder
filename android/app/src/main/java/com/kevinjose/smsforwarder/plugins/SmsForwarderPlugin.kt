package com.kevinjose.smsforwarder.plugins

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.telephony.SmsManager
import android.util.Log
import androidx.core.content.ContextCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import com.kevinjose.smsforwarder.services.RulesManager
import com.kevinjose.smsforwarder.services.SmsForwarderService

@CapacitorPlugin(
    name = "SmsForwarder",
    permissions = [
        Permission(
            strings = [Manifest.permission.RECEIVE_SMS],
            alias = "receiveSms"
        ),
        Permission(
            strings = [Manifest.permission.SEND_SMS],
            alias = "sendSms"
        ),
        Permission(
            strings = [Manifest.permission.READ_SMS],
            alias = "readSms"
        ),
        Permission(
            strings = [Manifest.permission.READ_PHONE_STATE],
            alias = "phoneState"
        ),
        Permission(
            strings = [Manifest.permission.POST_NOTIFICATIONS],
            alias = "notifications"
        )
    ]
)
class SmsForwarderPlugin : Plugin() {

    companion object {
        var instance: SmsForwarderPlugin? = null

        fun notifyIncomingSms(sender: String, body: String, timestamp: Long) {
            instance?.let { plugin ->
                val data = JSObject()
                data.put("sender", sender)
                data.put("body", body)
                data.put("timestamp", timestamp)
                plugin.notifyListeners("smsReceived", data)
            }
        }
    }

    override fun load() {
        instance = this
    }

    @PluginMethod
    fun startService(call: PluginCall) {
        val context = context
        val intent = Intent(context, SmsForwarderService::class.java)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(intent)
        } else {
            context.startService(intent)
        }

        // Save preference for auto-restart
        val prefs = context.getSharedPreferences("sms_forwarder", Context.MODE_PRIVATE)
        prefs.edit().putBoolean("service_enabled", true).apply()

        call.resolve(JSObject().put("started", true))
    }

    @PluginMethod
    fun stopService(call: PluginCall) {
        val context = context
        val intent = Intent(context, SmsForwarderService::class.java)
        context.stopService(intent)

        // Save preference
        val prefs = context.getSharedPreferences("sms_forwarder", Context.MODE_PRIVATE)
        prefs.edit().putBoolean("service_enabled", false).apply()

        call.resolve(JSObject().put("stopped", true))
    }

    @PluginMethod
    fun getServiceStatus(call: PluginCall) {
        val result = JSObject()
        result.put("isRunning", SmsForwarderService.isRunning)
        result.put("startedAt", SmsForwarderService.startedAt)
        call.resolve(result)
    }

    @PluginMethod
    fun sendSms(call: PluginCall) {
        val recipient = call.getString("recipient") ?: run {
            call.reject("Recipient is required")
            return
        }
        val message = call.getString("message") ?: run {
            call.reject("Message is required")
            return
        }

        try {
            val smsManager = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                context.getSystemService(SmsManager::class.java)
            } else {
                @Suppress("DEPRECATION")
                SmsManager.getDefault()
            }

            // Handle long messages
            val parts = smsManager.divideMessage(message)
            if (parts.size > 1) {
                smsManager.sendMultipartTextMessage(recipient, null, parts, null, null)
            } else {
                smsManager.sendTextMessage(recipient, null, message, null, null)
            }

            call.resolve(JSObject().put("sent", true))
        } catch (e: Exception) {
            call.reject("Failed to send SMS: ${e.message}")
        }
    }

    @PluginMethod
    fun checkAllPermissions(call: PluginCall) {
        val ctx = context ?: run {
            call.reject("Context not available")
            return
        }

        val result = JSObject()
        val permissionsObj = JSObject()

        val receiveSms = ContextCompat.checkSelfPermission(ctx, Manifest.permission.RECEIVE_SMS) == PackageManager.PERMISSION_GRANTED
        val sendSms = ContextCompat.checkSelfPermission(ctx, Manifest.permission.SEND_SMS) == PackageManager.PERMISSION_GRANTED
        val readSms = ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_SMS) == PackageManager.PERMISSION_GRANTED
        val phoneState = ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED

        val notifications = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
        } else {
            true // Pre-Android 13 doesn't need notification permission
        }

        permissionsObj.put("receiveSms", receiveSms)
        permissionsObj.put("sendSms", sendSms)
        permissionsObj.put("readSms", readSms)
        permissionsObj.put("phoneState", phoneState)
        permissionsObj.put("notifications", notifications)

        val allGranted = receiveSms && sendSms && readSms && phoneState && notifications

        result.put("allGranted", allGranted)
        result.put("permissions", permissionsObj)
        call.resolve(result)
    }

    @PluginMethod
    fun requestAllPermissions(call: PluginCall) {
        // Use aliases that match the @Permission annotations
        val aliasesToRequest = mutableListOf(
            "receiveSms",
            "sendSms",
            "readSms",
            "phoneState"
        )

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            aliasesToRequest.add("notifications")
        }

        requestPermissionForAliases(
            aliasesToRequest.toTypedArray(),
            call,
            "permissionsCallback"
        )
    }

    @PermissionCallback
    private fun permissionsCallback(call: PluginCall) {
        checkAllPermissions(call)
    }

    @PluginMethod
    fun checkBatteryOptimization(call: PluginCall) {
        val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        val isIgnoring = pm.isIgnoringBatteryOptimizations(context.packageName)
        call.resolve(JSObject().put("isOptimized", !isIgnoring))
    }

    @PluginMethod
    fun requestBatteryOptimizationExemption(call: PluginCall) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS)
            intent.data = Uri.parse("package:${context.packageName}")
            intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK
            context.startActivity(intent)
        }
        call.resolve()
    }

    @PluginMethod
    fun syncRules(call: PluginCall) {
        val rulesJson = call.getString("rules") ?: run {
            call.reject("Rules JSON is required")
            return
        }

        try {
            val rulesManager = RulesManager(context)
            rulesManager.saveRules(rulesJson)
            Log.d("SmsForwarderPlugin", "Rules synced successfully")
            call.resolve(JSObject().put("synced", true))
        } catch (e: Exception) {
            Log.e("SmsForwarderPlugin", "Failed to sync rules: ${e.message}")
            call.reject("Failed to sync rules: ${e.message}")
        }
    }

    @PluginMethod
    fun getPendingLogs(call: PluginCall) {
        try {
            val rulesManager = RulesManager(context)
            val logsJson = rulesManager.getPendingLogs()
            call.resolve(JSObject().put("logs", logsJson))
        } catch (e: Exception) {
            call.reject("Failed to get pending logs: ${e.message}")
        }
    }

    @PluginMethod
    fun clearPendingLogs(call: PluginCall) {
        try {
            val rulesManager = RulesManager(context)
            rulesManager.clearPendingLogs()
            call.resolve(JSObject().put("cleared", true))
        } catch (e: Exception) {
            call.reject("Failed to clear pending logs: ${e.message}")
        }
    }
}
