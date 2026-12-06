"use strict";
/* App identity. tools/stamp.mjs keeps BUILD in step with sw.js so a new upload reaches installed copies. */
const APP = { id: "vuong-quoc-co-nhi", version: "1.3.0", build: "66add40105" };
/* Family account and cloud sync (Supabase). Empty url = the game stays on this device only.
   The publishable key is meant to be public: what each account may read or write is enforced by the database (RLS). */
const CLOUD = { url: "https://qbvtlrkdysxphljaiohg.supabase.co", key: "sb_publishable_xaMMtLQ388RFJ7yld4Lbig_X0A6aUrx" };
