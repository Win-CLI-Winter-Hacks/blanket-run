import {
  CognitoIdentityProviderClient,
  InitiateAuthCommand,
  RespondToAuthChallengeCommand,
} from '@aws-sdk/client-cognito-identity-provider'
import { getAuthConfig } from './api'

const SESSION_KEY = 'blanket_run_session'

export function saveSession({ token, expiresAt }) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token, expiresAt }))
  } catch {
    // Ignore storage errors (e.g., restricted browsing mode) and stay signed in for this page view.
  }
}

export function loadSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (
      typeof parsed?.token !== 'string' ||
      !parsed.token ||
      typeof parsed?.expiresAt !== 'number' ||
      parsed.expiresAt <= Date.now()
    ) {
      sessionStorage.removeItem(SESSION_KEY)
      return null
    }
    return { token: parsed.token, expiresAt: parsed.expiresAt }
  } catch {
    clearSession()
    return null
  }
}

export function clearSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY)
  } catch {
    // Ignore storage cleanup errors.
  }
}

export async function startSignIn(username, password) {
  const { region, clientId } = await getAuthConfig()
  const client = new CognitoIdentityProviderClient({ region })
  const result = await client.send(new InitiateAuthCommand({
    ClientId: clientId,
    AuthFlow: 'USER_PASSWORD_AUTH',
    AuthParameters: { USERNAME: username, PASSWORD: password },
  }))
  if (result.ChallengeName === 'NEW_PASSWORD_REQUIRED') {
    return { changePassword: { client, clientId, username, session: result.Session } }
  }
  return readToken(result)
}

export async function finishSignIn(challenge, password) {
  const result = await challenge.client.send(new RespondToAuthChallengeCommand({
    ClientId: challenge.clientId,
    ChallengeName: 'NEW_PASSWORD_REQUIRED',
    Session: challenge.session,
    ChallengeResponses: { USERNAME: challenge.username, NEW_PASSWORD: password },
  }))
  return readToken(result)
}

function readToken({ AuthenticationResult: result }) {
  if (!result?.AccessToken) throw new Error('This sign-in requires an unsupported verification step.')
  return { token: result.AccessToken, expiresIn: result.ExpiresIn }
}
