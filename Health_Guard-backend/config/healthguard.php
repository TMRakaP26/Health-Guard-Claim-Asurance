<?php

return [
    'max_amount' => '99999999.99',
    'demo_seed' => env('DEMO_SEED_ENABLED', false),
    'features' => [
        'realtime' => env('FEATURE_REALTIME', false),
        'messages' => env('FEATURE_MESSAGES', true),
        'payments' => env('FEATURE_PAYMENTS', true),
        'email' => env('FEATURE_EMAIL', false),
        'retention' => env('FEATURE_RETENTION', false),
    ],
    'retention_days' => (int) env('RETENTION_DAYS', 0),
    'sla_hours' => (int) env('CLAIM_SLA_HOURS', 72),
    // Absolute lifetime of an administrator bearer token. Kept short because
    // the administrator session lives in browser storage (see docs/QA.md).
    'admin_session_minutes' => (int) env('ADMIN_SESSION_MINUTES', 120),
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),
];
