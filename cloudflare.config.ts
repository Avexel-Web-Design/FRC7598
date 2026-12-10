import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	// Same account as the legacy frc7598 Pages project.
	accountId: "e87627256aa02e9a62b363bea9fabd33",
	worker: {
		name: "frc7598",
		// Matches the production compatibility date previously set on the
		// Pages project in the dashboard.
		compatibilityDate: "2025-08-22",
		entrypoint: "worker/index.ts",
		env: {
			DB: bindings.d1({
				name: "frc7598",
				id: "cbfe2e3f-d4e9-4bc0-800b-2fc169ef044a",
			}),
			JWT_SECRET: bindings.secret(),
		},
	},
});
