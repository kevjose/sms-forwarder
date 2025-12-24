package com.kevinjose.smsforwarder.services

import android.content.Context
import android.content.SharedPreferences
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject

data class RuleCondition(
    val id: String,
    val field: String, // "sender" or "body"
    val operator: String, // "contains", "startsWith", "endsWith", "equals"
    val value: String,
    val caseSensitive: Boolean
)

data class RedactionPattern(
    val id: String,
    val pattern: String,
    val caseSensitive: Boolean
)

data class Rule(
    val id: String,
    val name: String,
    val enabled: Boolean,
    val conditions: List<RuleCondition>,
    val conditionLogic: String, // "AND" or "OR"
    val recipients: List<String>,
    val redactionPatterns: List<RedactionPattern>
)

data class ForwardLog(
    val id: String,
    val originalSender: String,
    val messageBody: String,
    val receivedAt: Long,
    val matchedRuleId: String?,
    val matchedRuleName: String?,
    val forwardedTo: List<String>,
    val status: String // "forwarded", "failed", "no_match"
)

class RulesManager(context: Context) {

    companion object {
        private const val TAG = "RulesManager"
        private const val PREFS_NAME = "sms_forwarder_rules"
        private const val RULES_KEY = "rules_json"
        private const val PENDING_LOGS_KEY = "pending_logs"
    }

    private val prefs: SharedPreferences = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun getRules(): List<Rule> {
        val rulesJson = prefs.getString(RULES_KEY, "[]") ?: "[]"
        return parseRules(rulesJson)
    }

    fun saveRules(rulesJson: String) {
        prefs.edit().putString(RULES_KEY, rulesJson).apply()
        Log.d(TAG, "Rules saved: $rulesJson")
    }

    fun matchRules(sender: String, body: String): Rule? {
        val rules = getRules()
        Log.d(TAG, "Matching against ${rules.size} rules")

        for (rule in rules) {
            if (!rule.enabled) continue

            val matches = if (rule.conditionLogic == "AND") {
                rule.conditions.all { matchCondition(it, sender, body) }
            } else {
                rule.conditions.any { matchCondition(it, sender, body) }
            }

            if (matches) {
                Log.d(TAG, "Rule matched: ${rule.name}")
                return rule
            }
        }

        Log.d(TAG, "No rules matched")
        return null
    }

    private fun matchCondition(condition: RuleCondition, sender: String, body: String): Boolean {
        val fieldValue = when (condition.field) {
            "sender" -> sender
            "body" -> body
            else -> return false
        }

        val compareValue = if (condition.caseSensitive) fieldValue else fieldValue.lowercase()
        val patternValue = if (condition.caseSensitive) condition.value else condition.value.lowercase()

        return when (condition.operator) {
            "contains" -> compareValue.contains(patternValue)
            "startsWith" -> compareValue.startsWith(patternValue)
            "endsWith" -> compareValue.endsWith(patternValue)
            "equals" -> compareValue == patternValue
            else -> false
        }
    }

    /**
     * Converts a user-friendly wildcard pattern to a regex.
     * - * = any text (any characters, any length including zero)
     * - # = any single digit (0-9)
     * All other characters are treated as literals.
     */
    fun wildcardPatternToRegex(pattern: String, caseSensitive: Boolean): Regex {
        // Escape regex special chars manually, preserving * and #
        val escaped = StringBuilder()
        for (char in pattern) {
            when (char) {
                '*' -> escaped.append(".*")
                '#' -> escaped.append("[0-9]")
                // Escape regex special characters
                '.', '+', '?', '^', '$', '{', '}', '(', ')', '|', '[', ']', '\\' -> {
                    escaped.append("\\")
                    escaped.append(char)
                }
                else -> escaped.append(char)
            }
        }

        val options = if (caseSensitive) setOf() else setOf(RegexOption.IGNORE_CASE)
        return Regex(escaped.toString(), options)
    }

    /**
     * Apply redaction patterns to a message body.
     * Returns the redacted message with matched patterns removed.
     */
    fun applyRedactions(body: String, patterns: List<RedactionPattern>): String {
        var result = body

        for (pattern in patterns) {
            if (pattern.pattern.isBlank()) continue
            val regex = wildcardPatternToRegex(pattern.pattern, pattern.caseSensitive)
            result = result.replace(regex, "")
        }

        // Clean up multiple spaces and trim
        return result.replace(Regex("\\s{2,}"), " ").trim()
    }

    fun addPendingLog(log: ForwardLog) {
        val logsJson = prefs.getString(PENDING_LOGS_KEY, "[]") ?: "[]"
        val logsArray = JSONArray(logsJson)

        val logObject = JSONObject().apply {
            put("id", log.id)
            put("originalSender", log.originalSender)
            put("messageBody", log.messageBody)
            put("receivedAt", log.receivedAt)
            put("matchedRuleId", log.matchedRuleId)
            put("matchedRuleName", log.matchedRuleName)
            put("forwardedTo", JSONArray(log.forwardedTo))
            put("status", log.status)
        }

        logsArray.put(logObject)
        prefs.edit().putString(PENDING_LOGS_KEY, logsArray.toString()).apply()
    }

    fun getPendingLogs(): String {
        return prefs.getString(PENDING_LOGS_KEY, "[]") ?: "[]"
    }

    fun clearPendingLogs() {
        prefs.edit().putString(PENDING_LOGS_KEY, "[]").apply()
    }

    private fun parseRules(json: String): List<Rule> {
        val rules = mutableListOf<Rule>()
        try {
            val jsonArray = JSONArray(json)
            for (i in 0 until jsonArray.length()) {
                val ruleObj = jsonArray.getJSONObject(i)

                val conditionsArray = ruleObj.getJSONArray("conditions")
                val conditions = mutableListOf<RuleCondition>()
                for (j in 0 until conditionsArray.length()) {
                    val condObj = conditionsArray.getJSONObject(j)
                    conditions.add(RuleCondition(
                        id = condObj.optString("id", ""),
                        field = condObj.optString("field", "body"),
                        operator = condObj.optString("operator", "contains"),
                        value = condObj.optString("value", ""),
                        caseSensitive = condObj.optBoolean("caseSensitive", false)
                    ))
                }

                val recipientsArray = ruleObj.getJSONArray("recipients")
                val recipients = mutableListOf<String>()
                for (j in 0 until recipientsArray.length()) {
                    recipients.add(recipientsArray.getString(j))
                }

                // Parse redaction patterns (default to empty list for existing rules)
                val redactionPatterns = mutableListOf<RedactionPattern>()
                val patternsArray = ruleObj.optJSONArray("redactionPatterns")
                if (patternsArray != null) {
                    for (j in 0 until patternsArray.length()) {
                        val patternObj = patternsArray.getJSONObject(j)
                        redactionPatterns.add(RedactionPattern(
                            id = patternObj.optString("id", ""),
                            pattern = patternObj.optString("pattern", ""),
                            caseSensitive = patternObj.optBoolean("caseSensitive", false)
                        ))
                    }
                }

                rules.add(Rule(
                    id = ruleObj.optString("id", ""),
                    name = ruleObj.optString("name", ""),
                    enabled = ruleObj.optBoolean("enabled", true),
                    conditions = conditions,
                    conditionLogic = ruleObj.optString("conditionLogic", "AND"),
                    recipients = recipients,
                    redactionPatterns = redactionPatterns
                ))
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error parsing rules: ${e.message}")
        }
        return rules
    }
}
