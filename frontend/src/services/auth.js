import {
  CognitoIdentityProviderClient,
  InitiateAuthCommand,
  RespondToAuthChallengeCommand,
} from '@aws-sdk/client-cognito-identity-provider'
import { getAuthConfig } from './api'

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
