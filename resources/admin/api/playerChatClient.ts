import axios from 'axios';

export const PLAYER_CHAT_TOKEN_KEY = 'superwin_player_chat_token';

const playerChatApi = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
    headers: {
        Accept: 'application/json',
    },
});

export function playerAuthHeaders(token: string) {
    return { Authorization: `Bearer ${token}` };
}

export default playerChatApi;
