#!/usr/bin/env node
/**
 * Emit a GitHub repository ruleset JSON for the main branch.
 *
 * Usage:
 *   node scripts/ruleset.mjs --bypass-user-id 123 \
 *     --check "verify (ubuntu-latest, node 22)" \
 *     --check "e2e (chromium)"
 */
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    name: { type: "string", default: "main-protection" },
    "bypass-user-id": { type: "string" },
    check: { type: "string", multiple: true },
  },
});

const checks = values.check?.length ? values.check : ["verify (ubuntu-latest, node 22)"];
const bypass = values["bypass-user-id"]
  ? [
      {
        actor_id: Number(values["bypass-user-id"]),
        actor_type: "User",
        bypass_mode: "always",
      },
    ]
  : [];

const ruleset = {
  name: values.name,
  target: "branch",
  enforcement: "active",
  conditions: {
    ref_name: {
      include: ["~DEFAULT_BRANCH"],
      exclude: [],
    },
  },
  rules: [
    {
      type: "pull_request",
      parameters: {
        required_approving_review_count: 0,
        dismiss_stale_reviews_on_push: true,
        require_code_owner_review: true,
        require_last_push_approval: false,
        required_review_thread_resolution: true,
        require_extra_approval_for_unattributed_changes: false,
        allowed_merge_methods: ["squash"],
      },
    },
    {
      type: "required_status_checks",
      parameters: {
        strict_required_status_checks_policy: true,
        required_status_checks: checks.map((context) => ({ context })),
      },
    },
    { type: "non_fast_forward" },
    { type: "deletion" },
    { type: "required_linear_history" },
  ],
  bypass_actors: bypass,
};

process.stdout.write(`${JSON.stringify(ruleset, null, 2)}\n`);
