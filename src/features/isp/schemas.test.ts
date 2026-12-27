import { describe, expect, it } from "vitest";
import {
	accountSchema,
	clientSchema,
	subscriptionSchema,
	tariffSchema,
} from "./schemas";

const tariff = {
	name: "Домашній",
	price: "299.99",
	speed: "300",
	traffic_limit: "",
	is_active: true,
};
const subscription = {
	client_id: "1",
	tariff_id: "2",
	start_date: "2026-12-01",
	end_date: "",
};

describe("ISP form contracts", () => {
	it("accepts an unlimited tariff without turning an empty limit into zero", () => {
		expect(tariffSchema.parse(tariff).traffic_limit).toBe("");
		expect(
			tariffSchema.parse({ ...tariff, traffic_limit: "0" }).traffic_limit
		).toBe("0");
	});
	it.each(["", "0", "-1", "12.345", "Infinity", "1000000.01"])(
		"rejects invalid monthly price %s",
		(price) => {
			expect(tariffSchema.safeParse({ ...tariff, price }).success).toBe(false);
		}
	);
	it("rejects fractional speed and negative traffic", () => {
		expect(tariffSchema.safeParse({ ...tariff, speed: "10.5" }).success).toBe(
			false
		);
		expect(
			tariffSchema.safeParse({ ...tariff, traffic_limit: "-1" }).success
		).toBe(false);
	});
	it("accepts zero client balance and trims the address", () => {
		expect(
			clientSchema.parse({
				user_id: "1",
				balance: "0.00",
				address: "  Київ, 1  ",
			}).address
		).toBe("Київ, 1");
	});
	it("requires a user and a non-empty address", () => {
		expect(
			clientSchema.safeParse({ user_id: "", balance: "0.00", address: "  " })
				.success
		).toBe(false);
	});
	it("allows an open end date and equal start/end dates", () => {
		expect(subscriptionSchema.safeParse(subscription).success).toBe(true);
		expect(
			subscriptionSchema.safeParse({
				...subscription,
				end_date: subscription.start_date,
			}).success
		).toBe(true);
	});
	it("rejects impossible dates and an end date before start", () => {
		expect(
			subscriptionSchema.safeParse({
				...subscription,
				start_date: "2026-02-30",
			}).success
		).toBe(false);
		const result = subscriptionSchema.safeParse({
			...subscription,
			end_date: "2026-11-30",
		});
		expect(result.success).toBe(false);
		if (!result.success)
			expect(result.error.issues[0]?.path).toEqual(["end_date"]);
	});
	it("rejects mismatched registration passwords", () => {
		expect(
			accountSchema.safeParse({
				email: "client@example.com",
				password: "pass1",
				passwordConfirm: "pass2",
			}).success
		).toBe(false);
	});
});
