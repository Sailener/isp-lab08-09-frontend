import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { z } from "zod";

const sessionSchema = z.object({
	id: z.number(),
	email: z.string(),
	name: z.string().nullable().optional(),
	role: z.string(),
	exp: z.number(),
});

export type Session = z.infer<typeof sessionSchema>;

export function readSession(token: string): Session | null {
	try {
		const payload = token.replace(/^Bearer\s+/i, "").split(".")[1];
		if (!payload) return null;
		const encoded = payload.replace(/-/g, "+").replace(/_/g, "/");
		const bytes = Uint8Array.from(atob(encoded), (character) =>
			character.charCodeAt(0)
		);
		const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
		const parsed = sessionSchema.safeParse(value);
		return parsed.success && parsed.data.exp * 1000 > Date.now()
			? parsed.data
			: null;
	} catch {
		return null;
	}
}

interface AuthState {
	token: string | null;
	user: Session | null;
	setToken: (token: string) => void;
	clear: () => void;
}

const initialToken = import.meta.env.VITE_API_AUTH_TOKEN?.trim() ?? "";
const initialUser = readSession(initialToken);

export const useAuthStore = create<AuthState>()(
	persist(
		(set) => ({
			token: initialUser
				? `Bearer ${initialToken.replace(/^Bearer\s+/i, "")}`
				: null,
			user: initialUser,
			setToken: (token): void => {
				const user = readSession(token);
				set({
					token: user ? `Bearer ${token.replace(/^Bearer\s+/i, "")}` : null,
					user,
				});
			},
			clear: (): void => {
				set({ token: null, user: null });
			},
		}),
		{
			name: "merezha-session",
			storage: createJSONStorage(() => sessionStorage),
			partialize: (state) => ({ token: state.token }),
			merge: (persisted, current) => {
				const saved = z
					.object({ token: z.string().nullable() })
					.safeParse(persisted);
				const token = saved.success ? saved.data.token : current.token;
				const user = token ? readSession(token) : null;
				return { ...current, token: user ? token : null, user };
			},
		}
	)
);
