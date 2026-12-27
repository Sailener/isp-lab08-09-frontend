export interface PublicUser {
	id: number;
	username: string | null;
	name: string | null;
	email: string;
}
export interface Tariff {
	id: number;
	name: string;
	price: string;
	speed: number;
	traffic_limit: number | null;
	is_active: boolean;
}
export interface Client {
	id: number;
	user_id: number;
	balance: string;
	address: string;
	user: PublicUser;
}
export interface Subscription {
	id: number;
	client_id: number;
	tariff_id: number;
	start_date: string;
	end_date: string | null;
	client: Client;
	tariff: Tariff;
}
export type TariffInput = Omit<Tariff, "id">;
export type ClientInput = Pick<Client, "user_id" | "balance" | "address">;
export type SubscriptionInput = Pick<
	Subscription,
	"client_id" | "tariff_id" | "start_date" | "end_date"
>;
