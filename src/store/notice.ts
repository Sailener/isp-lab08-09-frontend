import { create } from "zustand";

interface NoticeState {
	message: string | null;
	show: (message: string) => void;
	clear: () => void;
}

export const useNoticeStore = create<NoticeState>((set) => ({
	message: null,
	show: (message): void => {
		set({ message });
	},
	clear: (): void => {
		set({ message: null });
	},
}));
