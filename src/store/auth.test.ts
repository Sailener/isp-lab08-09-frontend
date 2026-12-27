import { afterEach, describe, expect, it } from "vitest";
import { readSession, useAuthStore } from "./auth";

function token(expires: number): string {
	return `header.${btoa(JSON.stringify({ id: 1, email: "admin@example.com", role: "ADMINISTRATOR", exp: expires }))}.signature`;
}
afterEach(() => {
	useAuthStore.getState().clear();
});

describe("session handling", () => {
	it("rejects expired or malformed tokens", () => {
		expect(readSession(token(1))).toBeNull();
		expect(readSession("not-a-token")).toBeNull();
	});
	it("normalizes the Bearer prefix and removes the session on logout", () => {
		useAuthStore.getState().setToken(token(Math.floor(Date.now() / 1000) + 60));
		expect(useAuthStore.getState().token?.startsWith("Bearer ")).toBe(true);
		expect(useAuthStore.getState().user?.email).toBe("admin@example.com");
		useAuthStore.getState().clear();
		expect(useAuthStore.getState().token).toBeNull();
		expect(useAuthStore.getState().user).toBeNull();
	});
});
