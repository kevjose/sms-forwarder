package com.kevinjose.smsforwarder;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;
import com.kevinjose.smsforwarder.plugins.SmsForwarderPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SmsForwarderPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
