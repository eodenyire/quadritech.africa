# Integration Guide - Quadritech Identity

This guide explains how to integrate Quadritech Identity with your applications in the Quadritech ecosystem.

## Overview

Quadritech Identity provides OAuth2.0/OIDC authentication. Applications use standard OAuth flows to authenticate users and obtain tokens.

## OAuth2/OIDC Flows

### 1. Authorization Code Flow (Recommended for Web Apps)

The most secure flow for server-side applications.

```
1. User visits app → app redirects to /oidc/authorize
2. User logs in and grants permission
3. Identity service redirects back with authorization code
4. App backend exchanges code for tokens
5. App receives access_token, refresh_token, id_token
```

**Example:**

```bash
# Step 1: Redirect user to authorize endpoint
https://identity.quadritech.dev/oidc/authorize?
  client_id=my-app&
  redirect_uri=https://myapp.quadritech.dev/callback&
  response_type=code&
  scope=openid profile email&
  state=random-state-value

# Step 2: User logs in and approves
# Browser redirects to: https://myapp.quadritech.dev/callback?code=AUTH_CODE&state=random-state-value

# Step 3: Backend exchanges code for tokens
curl -X POST https://identity.quadritech.dev/oidc/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=authorization_code" \
  -d "code=AUTH_CODE" \
  -d "client_id=my-app" \
  -d "client_secret=MY_SECRET" \
  -d "redirect_uri=https://myapp.quadritech.dev/callback"

# Response:
{
  "access_token": "eyJhbGc...",
  "refresh_token": "eyJhbGc...",
  "id_token": "eyJhbGc...",
  "token_type": "Bearer",
  "expires_in": 3600
}
```

### 2. PKCE Flow (For Mobile & SPAs)

Enhanced security for public clients without secrets.

```bash
# Step 1: Generate PKCE pair
code_verifier = random 128-char string
code_challenge = BASE64URL(SHA256(code_verifier))

# Step 2: Request with code_challenge
https://identity.quadritech.dev/oidc/authorize?
  client_id=my-spa&
  redirect_uri=https://myapp.quadritech.dev/callback&
  response_type=code&
  code_challenge=CHALLENGE&
  code_challenge_method=S256&
  scope=openid profile email

# Step 3: Exchange with code_verifier
curl -X POST https://identity.quadritech.dev/oidc/token \
  -d "grant_type=authorization_code" \
  -d "code=AUTH_CODE" \
  -d "client_id=my-spa" \
  -d "code_verifier=VERIFIER"
```

### 3. Implicit Flow (Legacy, Not Recommended)

For web apps that cannot safely store secrets.

```bash
https://identity.quadritech.dev/oidc/authorize?
  client_id=my-app&
  redirect_uri=https://myapp.quadritech.dev/callback&
  response_type=id_token token&
  scope=openid profile email

# Response: tokens in URL hash
https://myapp.quadritech.dev/callback#
  access_token=TOKEN&
  id_token=ID_TOKEN&
  token_type=Bearer&
  expires_in=3600
```

## Integrating with Different Platforms

### React/Next.js Frontend

**Using react-oidc-context:**

```bash
npm install react-oidc-context
```

```jsx
import { AuthProvider } from "react-oidc-context";

const oidcConfig = {
  authority: "https://identity.quadritech.dev",
  client_id: "my-app",
  redirect_uri: window.location.origin,
  client_secret: "MY_SECRET", // Only for backend
  scope: "openid profile email offline_access",
};

function App() {
  return (
    <AuthProvider {...oidcConfig}>
      <YourApp />
    </AuthProvider>
  );
}

function YourApp() {
  const auth = useAuth();

  if (auth.isLoading) return <div>Loading...</div>;

  if (auth.error) return <div>Error: {auth.error.message}</div>;

  if (auth.isAuthenticated) {
    return (
      <div>
        Hello {auth.user?.profile.name}
        <button onClick={() => auth.removeUser()}>Logout</button>
      </div>
    );
  }

  return <button onClick={() => auth.signinPopup()}>Login</button>;
}
```

### Node.js/Express Backend

**Using passport-oauth2:**

```bash
npm install passport passport-oauth2
```

```javascript
const passport = require("passport");
const OAuth2Strategy = require("passport-oauth2");

passport.use(
  "oauth2",
  new OAuth2Strategy(
    {
      authorizationURL: "https://identity.quadritech.dev/oidc/authorize",
      tokenURL: "https://identity.quadritech.dev/oidc/token",
      clientID: "my-app",
      clientSecret: "MY_SECRET",
      callbackURL: "http://localhost:3000/auth/callback",
    },
    (accessToken, refreshToken, profile, done) => {
      // Store user and tokens
      return done(null, { accessToken, refreshToken });
    }
  )
);

app.get("/auth/login", passport.authenticate("oauth2"));

app.get(
  "/auth/callback",
  passport.authenticate("oauth2", { failureRedirect: "/login" }),
  (req, res) => {
    res.redirect("/dashboard");
  }
);
```

### Python Backend

**Using authlib:**

```bash
pip install authlib flask
```

```python
from authlib.integrations.flask_client import OAuth

oauth = OAuth()
oauth.register(
    name='identity',
    client_id='my-app',
    client_secret='MY_SECRET',
    server_metadata_url='https://identity.quadritech.dev/.well-known/openid-configuration',
    client_kwargs={'scope': 'openid profile email offline_access'},
)

@app.route('/auth/login')
def login():
    redirect_uri = url_for('auth_callback', _external=True)
    return oauth.identity.authorize_redirect(redirect_uri)

@app.route('/auth/callback')
def auth_callback():
    token = oauth.identity.authorize_access_token()
    user = token.get('userinfo')
    # Store user session
    return redirect('/dashboard')
```

### Java/Spring Boot

**Using Spring Security OAuth2:**

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-oauth2-client</artifactId>
</dependency>
```

```yaml
spring:
  security:
    oauth2:
      client:
        registration:
          identity:
            client-id: my-app
            client-secret: MY_SECRET
            scope: openid,profile,email,offline_access
            authorization-grant-type: authorization_code
            redirect-uri: http://localhost:8080/login/oauth2/code/identity
        provider:
          identity:
            issuer-uri: https://identity.quadritech.dev
            authorization-uri: https://identity.quadritech.dev/oidc/authorize
            token-uri: https://identity.quadritech.dev/oidc/token
            user-info-uri: https://identity.quadritech.dev/oidc/userinfo
            user-name-attribute: sub
```

### .NET/C# Backend

**Using IdentityModel.OidcClient.Samples:**

```csharp
var settings = new OidcClientSettings
{
    Authority = "https://identity.quadritech.dev",
    ClientId = "my-app",
    ClientSecret = "MY_SECRET",
    RedirectUri = "http://localhost:5000/signin-oidc",
    Scope = "openid profile email offline_access",
};

var client = new OidcClient(settings);
var result = await client.LoginAsync();

if (result.IsError)
{
    Console.WriteLine($"Error: {result.Error}");
}
else
{
    var userInfo = await client.GetUserInfoAsync(result.AccessToken);
    Console.WriteLine($"User: {userInfo.Claims}");
}
```

## Command Center Integration

### Register QCC as OAuth Client

```sql
INSERT INTO oauth_clients (
  id, clientName, clientSecret, redirectUris, allowedScopes,
  clientType, grantTypes, responseTypes, authenticationMethod, isActive
) VALUES (
  'qcc',
  'Quadritech Command Center',
  '<bcrypt_hash_of_secret>',
  '["https://qcc.quadritech.dev/auth/callback"]',
  '["openid", "profile", "email"]',
  'confidential',
  '["authorization_code", "refresh_token"]',
  '["code"]',
  'client_secret_basic',
  true
);
```

### QCC Environment Configuration

```bash
# .env or deployment config
REACT_APP_IDENTITY_ISSUER=https://identity.quadritech.dev
REACT_APP_CLIENT_ID=qcc
REACT_APP_REDIRECT_URI=https://qcc.quadritech.dev/auth/callback
REACT_APP_SCOPES=openid profile email
```

### QCC Frontend Integration

```jsx
import { AuthProvider } from "react-oidc-context";

const oidcConfig = {
  authority: process.env.REACT_APP_IDENTITY_ISSUER,
  client_id: process.env.REACT_APP_CLIENT_ID,
  redirect_uri: process.env.REACT_APP_REDIRECT_URI,
  scope: process.env.REACT_APP_SCOPES,
};

export default function QCC() {
  return (
    <AuthProvider {...oidcConfig}>
      <App />
    </AuthProvider>
  );
}
```

## Token Handling

### Access Token

```javascript
// Always short-lived (1 hour default)
// Include in Authorization header for API calls
fetch("https://api.quadritech.dev/data", {
  headers: {
    Authorization: `Bearer ${accessToken}`,
  },
});
```

### Refresh Token

```javascript
// Long-lived (7 days default)
// Use to get new access token when expired
const refreshAccessToken = async (refreshToken) => {
  const response = await fetch(
    "https://identity.quadritech.dev/oidc/token",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: "my-app",
        client_secret: "MY_SECRET",
      }),
    }
  );
  return response.json();
};
```

### ID Token

```javascript
// Contains user profile information
// Verify signature before trusting claims
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode("JWT_SECRET");
const verified = await jwtVerify(idToken, secret);
console.log("User:", verified.payload);
```

## Scopes

Supported scopes:

- `openid` - Required for OIDC, includes `sub` (user ID)
- `profile` - User name, picture, locale
- `email` - User email and email_verified
- `phone` - Phone number (future)
- `address` - Address information (future)
- `offline_access` - Issue refresh token

## User Info Claims

Access user profile:

```bash
curl -H "Authorization: Bearer ACCESS_TOKEN" \
  https://identity.quadritech.dev/oidc/userinfo
```

Response:

```json
{
  "sub": "123",
  "email": "user@quadritech.dev",
  "email_verified": true,
  "name": "John Doe",
  "given_name": "John",
  "family_name": "Doe",
  "picture": "https://...",
  "locale": "en-US",
  "updated_at": 1234567890
}
```

## Logout

### End Session for User

```javascript
// Redirect to logout endpoint
window.location.href = `https://identity.quadritech.dev/oidc/logout?
  id_token_hint=${idToken}&
  post_logout_redirect_uri=https://myapp.quadritech.dev`;
```

### Backend Session Cleanup

```javascript
// Call API to logout
await fetch("https://identity.quadritech.dev/api/auth/logout", {
  method: "POST",
  credentials: "include",
});

// Clear local tokens
localStorage.removeItem("access_token");
localStorage.removeItem("refresh_token");
localStorage.removeItem("id_token");
```

## Error Handling

Common errors and solutions:

```
error=invalid_client
  → Check client_id and client_secret

error=invalid_redirect_uri
  → Redirect URI not registered; add to oauth_clients.redirectUris

error=invalid_grant
  → Authorization code expired (10 min) or already used

error=invalid_scope
  → Requested scope not in client's allowedScopes

error=unauthorized_client
  → Client not authorized for requested response_type
```

## Security Best Practices

1. **Always use HTTPS** in production
2. **Never expose client_secret** in frontend code
3. **Validate access tokens** before trusting claims
4. **Use PKCE** for all public clients (SPA, mobile)
5. **Implement token refresh** before expiry
6. **Clear tokens** on logout
7. **Use secure cookies** (HttpOnly, Secure, SameSite)
8. **Monitor audit logs** for suspicious activity

## Testing Integration

### Manual OAuth Flow

```bash
# 1. Start local identity service
docker-compose up

# 2. Create test client
curl -X POST http://localhost:3001/api/users \
  -H "Cookie: session_id=ADMIN_SESSION" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "test123"
  }'

# 3. Test OAuth flow
# Browser: http://localhost:3001/oidc/authorize?client_id=qcc-client&...
```

### Integration Tests

Create a test suite for OAuth integration:

```javascript
describe("OIDC Integration", () => {
  it("should authorize and return tokens", async () => {
    const response = await fetch(
      "http://localhost:3001/oidc/authorize",
      {
        redirect: "follow",
        // ... flow
      }
    );
    expect(response.status).toBe(200);
  });

  it("should refresh access token", async () => {
    // ... refresh flow test
  });
});
```

## Support

For integration issues:
1. Check [API Documentation](/api-docs)
2. Review [Development Guide](./DEVELOPMENT.md)
3. Contact: platform@quadritech.dev
