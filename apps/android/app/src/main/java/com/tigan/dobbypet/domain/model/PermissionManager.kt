package com.tigan.dobbypet.domain.model

/**
 * Generic client-side permission map used to GATE UI only. The backend is the source of
 * truth for authorization; this map can drift and must never be relied on for security.
 *
 * Model an (action × subject) ability table per role, with a "manage all" short-circuit.
 * Replace [Action]/[Subject] and [rulesForRole] with your app's real permission model.
 */

enum class Action {
    MANAGE, CREATE, READ, UPDATE, DELETE
}

enum class Subject {
    ALL,
    USER, PROFILE, SETTINGS
}

private data class Rule(val action: Action, val subject: Subject)

object PermissionManager {

    fun can(role: UserRole, action: Action, subject: Subject): Boolean {
        val rules = rulesForRole(role)

        // "manage all" short-circuit
        if (rules.any { it.action == Action.MANAGE && it.subject == Subject.ALL }) {
            return true
        }
        // "manage <subject>" grants all actions on that subject
        if (rules.any { it.action == Action.MANAGE && it.subject == subject }) {
            return true
        }
        return rules.any { it.action == action && it.subject == subject }
    }

    private fun rulesForRole(role: UserRole): List<Rule> = when (role) {
        UserRole.ADMIN -> listOf(
            Rule(Action.MANAGE, Subject.ALL),
        )

        UserRole.MEMBER -> listOf(
            Rule(Action.READ, Subject.PROFILE),
            Rule(Action.UPDATE, Subject.PROFILE),
            Rule(Action.READ, Subject.SETTINGS),
        )
    }
}
