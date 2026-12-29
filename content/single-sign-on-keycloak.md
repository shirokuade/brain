---
title: AI platform deep dive 6: single sign-on with Keycloak, step by step
group: cloud
summary: What happens between clicking "log in" and the first page, how to read a token, which four checks an application must make, how groups travel from Active Directory, how long a dismissed person can still work, running Keycloak itself, four faults, and seven interview questions.
order: 6.6
tags: keycloak, single sign-on, sso, openid connect, oidc, oauth, jwt, token, pkce, active directory, ldap, groups, roles, session, identity provider, rfc 9700, interview questions
links: ai-platform-architecture, llm-gateway-observability, era-ai-platform, ad-operations-security, azure-identity-governance, zero-trust-security, windows-clustering-hybrid-identity, langgraph-mcp-build, itsm-platform-rollout, ai-platform-operations
---

*Part of the [[ai-platform-architecture|AI platform chapter]]. It continues [[llm-gateway-observability|the gateway, sign-on and observability]].*

In the proof of concept for an on-premises AI platform that I run, **Keycloak** does the sign-on. This page explains how such a sign-on works in general. The company, names, times and faults in the examples are invented.

## 1. Eight steps in one second

An application that asks for a password itself must store it, protect it and reset it. With single sign-on, it never sees the password. It asks someone it trusts: *who is this?*

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Chat app
  participant K as Keycloak
  participant D as Directory
  B->>A: 1. Open the page
  A-->>B: 2. Go to Keycloak
  B->>K: 3. Log in
  K->>D: 4. Password right?
  K-->>B: 5. Back, with a code
  B->>A: 6. Deliver the code
  A->>K: 7. Code for tokens
  K-->>A: 8. Tokens
```

This procedure is called **OpenID Connect** with an *authorization code*. Why the detour with the code in steps 5 to 7? Whatever passes through the browser can end up in a history, a log or a browser extension. The code is worthless on its own, short-lived and can be used once. The tokens travel only between the two servers.

At the second application, the browser already has a session with Keycloak. Step 3 disappears, and the user notices only a short flicker. This is the "single" in single sign-on.

**PKCE** protects the code further. In step 2, the application sends the fingerprint of a secret number, and in step 7 the number itself. A thief who has the code but not the number receives nothing.

## 2. Reading a token

A token has three parts, separated by dots: a header, the content and a signature. The content isn't encrypted. Anyone can read it, so never put a secret inside.

```text
{
  "iss": "https://sso.example.com/realms/company",     who issued it
  "sub": "8f1c...e2",                                  who it is about
  "aud": "chat-app",                                   who it is meant for
  "exp": 1798650300,                                   valid until
  "preferred_username": "anna",
  "groups": ["ai-users", "team-maintenance"]
}
```

Three kinds are easily confused:

| Token | Question it answers | For whom |
|---|---|---|
| **ID token** | Who has logged in? | The application itself |
| **Access token** | What may be called? | The interface behind it, such as the LLM gateway |
| **Refresh token** | May I have a new access token? | Only Keycloak |

**Four checks** belong in every application that receives a token. If one is missing, the rest is decoration:

1. Is the **signature** right, with a key that comes from Keycloak?
2. Is it from **my** issuer (`iss`)?
3. Is it meant for **me** (`aud`)?
4. Is it still **valid** (`exp`)?

The third is forgotten most often. Without it, a token issued for the canteen's menu app opens the document search too, since both are signed by the same Keycloak. Use a maintained library, and test it by sending a token for the *wrong* application. It has to be refused.

## 3. Groups: from the directory to the document

Keycloak can use Active Directory through LDAP. Passwords [aren't copied](https://ahus1.github.io/keycloak-antora/server-admin/latest/user-federation/ldap): the directory checks them each time. A *mapper* takes over the groups, and another reads if an account in Active Directory is disabled or has to change its password. Use `ldaps`, so that passwords don't cross the network in the clear, and the mode `READ_ONLY`, unless Keycloak really is to change something in the directory.

Now groups become decisions:

```mermaid
flowchart LR
  A[AD group<br/>team-maintenance] --> B[Keycloak<br/>puts it in<br/>the token]
  B --> C[Gateway:<br/>which model?]
  B --> D[Search:<br/>which<br/>documents?]
  B --> E[Portal:<br/>which<br/>buttons?]
```

**Don't send all groups.** An employee of twenty years can be in 200 of them. At 40 characters each, that's 8,000 bytes, and about 10,700 after encoding. Many web servers refuse a request header above 8 KB. The result is a strange fault: login works for everyone except for the people who have been there longest. Let only groups with a certain prefix through, such as `ai-`.

**Separate roles from groups.** The application should ask "does this person have the role *editor*?" and not "is this person in *GG_JKT_MNT_03*?" Keycloak translates one to the other. If the department is renamed, nobody has to change the application.

## 4. How long can a dismissed person continue to work?

This is the auditor's best question. The answer lies in three times. The values are [Keycloak's defaults](https://enterprise-ai.docs.amd.com/en/v2.2/workbench/session-lifetime.html), and yours may be different:

| Setting | Default | Meaning |
|---|---|---|
| Access token lifespan | 5 minutes | How long an application believes a token without asking |
| SSO session idle | 30 minutes | Ends after this time without activity |
| SSO session max | 10 hours | Ends in any case |

Anna is dismissed at 14:00, and her account in Active Directory is disabled.

- She can't log in **again** from this moment.
- The **access token** she already has works until 14:05 at the latest, since an application checks only signature and time, and doesn't ask Keycloak.
- What happens at the next **refresh** depends on whether Keycloak looks into the directory again. Don't assume it. **Test it** with a test account and write the result down.
- An application that starts its **own session** after login may let her in for hours. This is the usual hole, and it isn't in Keycloak.

For serious cases, there is a manual step: end the sessions of this user in Keycloak. Put it on the checklist for people leaving, next to the badge and the laptop.

Shorter times are safer and more annoying, and they put more load on Keycloak. With 2,000 people at work and a token life of 5 minutes, there are 2,000 ÷ 300 ≈ **7 refreshes a second**. With one minute, it would be 33.

## 5. Settings for each application

Each application is registered as a *client*. The security recommendations for OAuth were collected in 2025 in [RFC 9700](https://rfc-editor.org/rfc/rfc9700.html). As a checklist:

- **The return address exactly**, without `*`. The standard requires that the two addresses are *equal*. With `https://chat.example.com/*`, one careless page of the application is enough to steal codes.
- **PKCE on**, also for applications that have a secret. For those without one, it's mandatory.
- **Implicit flow off.** It sends tokens through the browser.
- **Direct password login off.** The standard says that it *must not* be used, since the application would see the password again.
- **One client per application**, with its own secret from a vault. If three applications share one, you can never replace it.
- **For machines**, a separate client with its own few rights. A nightly job isn't a person and shouldn't borrow one's account.

## 6. Running Keycloak itself

If Keycloak is down, *nobody* gets in *anywhere*. This makes a small service the most important one in the building.

- **Two nodes** behind a load balancer, and a **real database** with a backup. The built-in file database is for trying things out.
- **Start mode:** `start-dev` is for laptops. In production it's `start`, with HTTPS and a fixed host name.
- **Protect the administration.** Limit the admin pages to the management network, require a second factor and use personal accounts.
- **Emergency access.** Every connected application needs a way in for one administrator without Keycloak. Otherwise you can't repair the application that you need to repair Keycloak.
- **Configuration as code.** Which clients exist and why should be in version control. Settings that were clicked together can't be rebuilt at night.
- **Updates.** Identity software is attractive to attackers, and new versions appear often. Since version 26.6, [patch releases can be installed without interruption](https://heise.de/-11250686). Always read the notes: small versions have changed the behaviour of return addresses and administration rights too ([upgrade guide](https://www.keycloak.org/docs/26.8.4/upgrading/)).

**What to monitor:** failed logins per minute (an attack, or an expired certificate), the time a login takes, the connection to the directory, and the days left on *every* certificate in the chain. A complete artificial login every five minutes finds nearly all of it.

::: remember Code, token, four checks, three times
The browser carries only a **code**. The **token** can be read by anyone. The application makes **four checks**. **Three times** decide how long a person who has left can still work.
:::

## 7. Four faults (invented, but typical)

**"Invalid redirect URI", since this morning.** The application got a new address, and the client in Keycloak only knows the old one. Compare them character by character, including the slash at the end and `http` against `https`. Behind a load balancer, the application often believes that it's running on `http`, because the encryption ends before it.

**An endless loop.** The browser jumps back and forth between the application and Keycloak. Keycloak says: logged in. The application says: unknown. Usually the application can't store its own cookie, or a load balancer sends the second request to another node that doesn't know the session.

**"Token is not active", but only on one server.** The clock of this server is three minutes behind, so for it the token comes from the future. Repair the time. Don't solve it with a tolerance of ten minutes ([[linux-server-year]]).

**Everyone is out at 09:00 on Monday.** The certificate for `ldaps` on the domain controller was renewed over the weekend, by a new internal authority. Keycloak doesn't trust it. *Lesson: when you change an authority, search for everyone who checks certificates and not only for those who show them.*

::: gap Interview the copy of me
- ✏️ Which applications in our proof of concept use Keycloak today?
- ✏️ Do the groups come from the company's directory or were they created in Keycloak?
- What would have to change before it could go into production?
:::

## Seven interview questions

**1. Explain OAuth and OpenID Connect in two sentences.**
OAuth lets an application receive limited access to something without knowing the password. OpenID Connect adds a standard statement of *who* logged in, the ID token.

**2. Why isn't the token sent directly to the browser?**
Because the browser is the least protected place in the chain. A short-lived code that can be used once passes through it, and the application exchanges it directly with the identity server. PKCE makes a stolen code useless.

**3. What does an application have to check in a token?**
Signature, issuer, audience and expiry. I'd test the audience on purpose with a token for another application, since it's the check most often missing.

**4. Keycloak or Entra ID?**
If the company already uses Microsoft 365 and all applications can reach it, Entra ID: one less system to run. Keycloak is right if the platform must work without the internet, if data must stay in the building, or if several directories must be brought together. The two can be combined, with Entra ID as the source behind Keycloak.

**5. An employee leaves. When do they lose access?**
New logins stop as soon as the account is disabled. Existing access tokens run for a few more minutes. The sessions of the applications themselves are the risk, so I'd test each one and add ending the sessions to the leaving process.

**6. How do you give an AI assistant the user's rights?**
The user's identity must reach the search and the tools, with a token that is meant for that service. The assistant must not use one powerful account for everybody. Otherwise it can tell any person what only a few may read ([[langgraph-mcp-build]]).

**7. What happens if the identity service fails?**
People with valid sessions work on for a while, and new logins fail. So: two nodes, a replicated database, an emergency account per application and a practised restore.

```flashcards
What passes through the browser in the code flow? | Only a short-lived code that can be used once, not the tokens.
What does PKCE prevent? | A stolen code being exchanged by somebody else.
Is the content of a signed token secret? | No. Anyone can read it; the signature only prevents changes.
Four checks on a token? | Signature, issuer, audience, expiry.
ID token versus access token? | Who logged in, for the app; what may be called, for the interface.
Why limit the groups in a token? | Too many make the request header too large for web servers.
Keycloak's default access token life? | Five minutes.
Which login flow must not be used according to RFC 9700? | The one in which the application takes the user's password.
```

## References

- IETF (2025), *RFC 9700: Best Current Practice for OAuth 2.0 Security*: [rfc-editor.org](https://rfc-editor.org/rfc/rfc9700.html)
- Keycloak, *Upgrading guide*: [keycloak.org](https://www.keycloak.org/docs/26.8.4/upgrading/)
- Keycloak, *LDAP and Active Directory*: [server administration guide](https://ahus1.github.io/keycloak-antora/server-admin/latest/user-federation/ldap)
- Keycloak, *Session and token timeouts*: [server administration guide](https://ahus1.github.io/keycloak-antora/server-admin/latest/sessions/timeouts)
- AMD, *Session lifetime* (lists Keycloak's defaults): [enterprise-ai.docs.amd.com](https://enterprise-ai.docs.amd.com/en/v2.2/workbench/session-lifetime.html)

*Checked in December 2026.*
