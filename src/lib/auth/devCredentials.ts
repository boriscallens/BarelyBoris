import type { Provider } from '@auth/core/providers';
import Credentials from '@auth/core/providers/credentials';
import type { User } from '@auth/core/types';

/**
 * Local development only: signs in any username so the authenticated UI and
 * the `/protected` route can be exercised without a Pocket ID round trip.
 */
export default function DevCredentials(): Provider {
	return Credentials({
		id: 'dev',
		name: 'Development login',
		credentials: {
			username: { label: 'Username' },
			password: { label: 'Password', type: 'password' }
		},
		authorize(credentials): User {
			const raw = credentials?.username;
			const username = typeof raw === 'string' && raw ? raw : 'test';
			return { id: `dev:${username}`, name: username, email: `${username}@test.invalid` };
		}
	});
}
