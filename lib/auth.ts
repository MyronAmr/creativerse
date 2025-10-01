'use server';

// This is a mock authentication file for server components.
// In a real app, you would use your authentication provider (e.g., NextAuth.js, Clerk, etc.)
// to get the current user's session from the request headers or cookies.
import { getUserByEmail, getUsers } from "./api";
import type { User } from "./types";
import { cookies } from 'next/headers';

const FAKE_SESSION_KEY = 'inventra-session';

// This function now uses next/headers to read the session cookie on the server.
async function getSessionUserFromCookie(): Promise<User | null> {
    const cookieStore = cookies();
    const sessionCookie = cookieStore.get(FAKE_SESSION_KEY);

    if (!sessionCookie?.value) {
        return null;
    }

    try {
        const sessionUser = JSON.parse(sessionCookie.value) as User;
        // Re-validate the user from the "database" to ensure they still exist
        const validUser = await getUserByEmail(sessionUser.email);
        if (validUser && validUser.id === sessionUser.id) {
            return validUser;
        }
        return null;
    } catch (error) {
        console.error('Failed to parse session cookie:', error);
        return null;
    }
}


export async function getAuthenticatedUser(): Promise<User | null> {
    try {
        // This now correctly reads from the cookie on the server-side.
        const user = await getSessionUserFromCookie();
        return user;
    } catch (error) {
        console.error("Authentication error:", error);
        return null;
    }
}
