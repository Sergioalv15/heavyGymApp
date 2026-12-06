package com.heavy.app

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle

/**
 * Opened by Health Connect when the user asks why Heavy reads their steps
 * (ACTION_SHOW_PERMISSIONS_RATIONALE / VIEW_PERMISSION_USAGE). Google Play requires
 * this entry point to show the app's privacy policy, so it opens the public policy page.
 */
class PermissionsRationaleActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val policy = Intent(Intent.ACTION_VIEW, Uri.parse(getString(R.string.privacy_policy_url)))
        try {
            startActivity(policy)
        } catch (_: ActivityNotFoundException) {
            // No browser installed: fall back to the app, whose settings screen also links the policy.
            packageManager.getLaunchIntentForPackage(packageName)?.let(::startActivity)
        }
        finish()
    }
}
