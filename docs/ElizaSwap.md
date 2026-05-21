# Eliza Swap: Migration to Legacy Avatars (Eliza)

This document outlines the plan to replace the current stateless "Eliza" chatbot in HEIR.ES with a robust, persistent multi-agent system based on the [heirlabs/eliza](https://github.com/heirlabs/eliza.git) repository.

## 1. Objectives

1.  **Swap Implementation**: Replace the current Venice AI direct integration with a self-hosted Eliza microservice.
2.  **One Agent Per Account**: Ensure every user has a dedicated, persistent Eliza agent instance tied to their account.
3.  **Legacy Avatars**: Enable the creation of "Legacy Avatars" (formerly "Memorial Agents") for deceased individuals.
4.  **Scalability**: Deploy Eliza on a dedicated Railway service to ensure scalability independent of the main backend.
5.  **Preserve Functionality**: Maintain existing voice input, beneficiary extraction, and inheritance logic.

## 2. Architecture Overview

We will move from a monolithic stateless route to a microservice architecture.

```mermaid
graph TD
    User[User / Frontend] <-->|HTTPS| HeirAPI[HEIR Backend API]
    HeirAPI <-->|Internal API| ElizaService[Eliza Service (Railway)]
    ElizaService <-->|Persist| AgentDB[(Eliza DB)]
    HeirAPI <-->|Persist| UserDB[(HEIR User DB)]
```

-   **Eliza Service**: A dedicated deployment of the `packages/server` from the `heirlabs/eliza` repo, hosted on a separate Railway project/service.
-   **HEIR Backend**: Acts as an orchestrator, managing user-to-agent mapping and proxying chat requests.

## 3. Implementation Plan

### Phase 1: Eliza Service Deployment

1.  **Setup Service**:
    -   Clone the source repository: `git clone https://github.com/AlphaTONCapital/ElizaATON.git` into `eliza-service`.
    -   (Optional) Set remote to `heirlabs/eliza` if you have write access: `git remote set-url origin https://github.com/heirlabs/eliza.git`.
    -   Deploy `packages/server` as a standalone service on Railway.
    -   Configure a dedicated PostgreSQL database for Eliza to store agent state, memories, and knowledge.
2.  **Network Config**:
    -   Ensure `HEIR Backend` can communicate with `ElizaService` internally (or via secured public URL).
    -   Secure the `ElizaService` API (restrict access to HEIR Backend IP/VPC or use API Key auth).

### Phase 2: Backend Integration (One Agent Per Account)

Modify `server/routes/chat.js` to handle agent lifecycle:

1.  **Agent Provisioning (Lazy Creation)**:
    -   When a user initiates a chat, check `UserDB` for an existing `companionAgentId`.
    -   If null, call `ElizaService` (`POST /agents`) to create a new agent.
        -   **Character Config**: Construct a character JSON based on the user's selected jurisdiction/template (e.g., "Islamic Inheritance Expert" vs "Civil Law Expert").
        -   **System Prompt**: Inject the existing `SYSTEM_PROMPT_BASE` into the character's settings to preserve "ACTION block" logic.
    -   Save the returned `uuid` as `companionAgentId` in `UserDB`.

2.  **Message Routing**:
    -   Route incoming chat messages to `ElizaService`: `POST /:agentId/message`.
    -   Pass the user's inputs (text/voice transcript) and context.

3.  **Agent Removal**:
    -   Implement a cleanup hook: When a user account is deleted, call `ElizaService` (`DELETE /agents/:id`) to wipe the agent's data.

### Phase 3: Legacy Avatar Service

Create a new feature `LegacyAvatarService` for creating avatars of deceased individuals:

1.  **Data Collection UI**:
    -   New wizard step or standalone page to upload:
        -   Biographical text / Obituary.
        -   Writing samples (emails, letters) for style mimicry.
        -   Voice samples (future).
2.  **Agent Generation**:
    -   Backend processes this data to generate a custom `character.json`.
    -   Call `ElizaService` (`POST /agents`) with this custom character.
    -   Store `legacyAvatarId` in a `LegacyAvatars` table linked to the user.
3.  **Interaction**:
    -   Allow users to "chat" with the Legacy Avatar via a dedicated UI interface.

### Phase 4: Frontend Adjustments

1.  **Update `EstateInterview.jsx`**:
    -   The frontend can remain largely unchanged if the backend preserves the API contract (returning `message: { content: ... }`).
    -   Ensure "ACTION blocks" are still parsed correctly from the Eliza response.
2.  **Multi-Agent UI**:
    -   Add a dashboard widget to switch between "Estate Companion" (Functional) and "Legacy Avatars" (Emotional).

## 4. Technical Details

### Agent Configuration (Character JSON)

We will adapt the current `server/routes/chat.js` prompt into an Eliza Character format:

```json
{
  "name": "Eliza Estate Companion",
  "system": "You are Eliza... [Insert content from SYSTEM_PROMPT_BASE]",
  "modelProvider": "venice", 
  "bio": ["Expert in estate planning", "Empathetic listener"],
  "settings": {
    "voice": { "model": "en_US-hfc_female-medium" }
  }
}
```

### API Mapping

| Action | HEIR Backend | Eliza Service API |
| :--- | :--- | :--- |
| **Create Agent** | `POST /api/agents/provision` | `POST /agents` |
| **Chat** | `POST /api/chat` | `POST /:agentId/message` |
| **Delete** | `DELETE /api/account` | `DELETE /agents/:id` |

## 5. Migration Checklist

-   [ ] Clone `heirlabs/eliza` into `eliza-service` & Configure for Railway.
-   [ ] Set up Postgres DB for Eliza.
-   [ ] Create `AgentService` in HEIR backend to wrap Eliza API calls.
-   [ ] Update `User` schema to store `companionAgentId` and `legacyAvatarIds`.
-   [ ] Refactor `chat.js` to use `AgentService`.
-   [ ] Test "ACTION block" extraction with new agent responses.
-   [ ] Deploy & Verify.

