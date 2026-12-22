# System overview

Back to the [feature walkthrough](README.md). See also [architecture overview](../architecture/README.md), [architecture: API contract and generated client](../architecture/api-contract.md).

```mermaid
flowchart LR
    Browser["Browser<br/>React 19, TanStack Router, Query, Form"]
    Client["Script or AI client<br/>personal API token;<br/>REST or MCP at /api/mcp"]
    Caddy["Caddy<br/>static site, security headers, /api proxy"]
    Maps[["maps volume<br/>lithuania.pmtiles, read only"]]
    Api["ASP.NET Core API<br/>FastEndpoints, background jobs, Tesseract"]
    Db[("PostgreSQL 18<br/>db_data volume")]
    Keys[["auth_keys volume<br/>JWT signing key, Data Protection keys"]]
    Backups[["backups volume<br/>backup archives"]]
    Files[["attachments volume<br/>receipts and files"]]
    Inbox[["import_inbox volume<br/>statement files, done/, failed/"]]
    Ecb["Frankfurter<br/>ECB reference rates"]
    Ibkr["Interactive Brokers<br/>Flex Web Service"]
    Prices["EODHD and Kraken<br/>closing prices"]
    Smtp["SMTP server"]
    Discord["Discord webhook"]
    Telegram["Telegram Bot API"]

    Browser -->|"same origin"| Caddy
    Client -->|"HTTPS, Authorization header"| Caddy
    Caddy -->|"/api/*"| Api
    Caddy --> Maps
    Api --> Db
    Api --> Keys
    Api --> Backups
    Api --> Files
    Api --> Inbox
    Api -->|"every 6 h and on demand"| Ecb
    Api -->|"daily and Sync now"| Ibkr
    Api -->|"every 6 h while switched on"| Prices
    Api -->|"email outbox, every minute"| Smtp
    Api -->|"chat outbox, every 30 s"| Discord
    Api -->|"chat outbox, every 30 s"| Telegram
```

## Path of one request

```mermaid
flowchart TD
    Req["HTTP request /api/..."] --> Cross{"Not GET, HEAD or OPTIONS, and Sec-Fetch-Site present,<br/>not empty, and neither same-origin nor none?"}
    Cross -->|"yes"| R403X["403 access.forbidden"]
    Cross -->|"no"| Auth["Authentication: jx_access cookie,<br/>or a personal API token in Authorization"]
    Auth --> Rate{"Token over 60 requests a minute?"}
    Rate -->|"yes"| R429T["429 token.rateLimited"]
    Rate -->|"no"| TokGate{"Called with a token?"}
    TokGate -->|"ApiTokens off"| R404T["404 feature.disabled"]
    TokGate -->|"route not readable or writable by this token"| R403T["403 token.notAllowed"]
    TokGate -->|"allowed, or a cookie session"| Authz{"Authorization"}
    Authz -->|"no or bad token, stamp changed, user deactivated"| R401["401"]
    Authz -->|"Roles(Admin) and caller is Member"| R403["403"]
    Authz --> Gate["FeatureGateMiddleware<br/>RequiresFeature on the endpoint group"]
    Gate -->|"feature off"| R404F["404 problem+json, errors[].code feature.disabled"]
    Gate --> Scope["ActiveHouseholdMiddleware<br/>X-Active-Household narrows the query filters"]
    Scope -->|"header and query disagree"| R400S["400 household.scopeMismatch"]
    Scope --> Idem["IdempotencyMiddleware<br/>a token POST or PATCH with Idempotency-Key<br/>replays the stored answer of the same request within a day"]
    Idem --> Throttle{"Endpoint throttled?"}
    Throttle -->|"limit hit"| R429["429"]
    Throttle -->|"ok"| Bind["Binding and FluentValidation"]
    Bind -->|"invalid"| R400["400 problem+json<br/>errors[].name = JSON path, errors[].code"]
    Bind --> Endpoint["Endpoint"]
    Endpoint --> Service["Feature service"]
    Service --> Ctx["AppDbContext<br/>owner and household query filters"]
    Ctx --> Db[("PostgreSQL")]
    Service -->|"Result of T"| Endpoint
    Endpoint -->|"OkOrProblemAsync"| Resp["2xx response or problem+json<br/>notFound 404, conflict 409, forbidden 403"]
```

## Frontend data path

```mermaid
flowchart TD
    Nav["Navigation or link hover"] --> Loader["Route loader: warm()<br/>prefetchQuery, never awaits"]
    Loader --> Cache[("TanStack Query cache")]
    Page["Page component<br/>useXxxSuspense"] --> Cache
    Cache -->|"no data yet"| Boundary["QueryBoundary<br/>Suspense skeleton"]
    Cache -->|"failed with no data"| ErrState["QueryBoundary error state with retry"]
    Cache -->|"refetch failed, data on screen"| Toast["one toast, rows stay"]
    Filter["Filter, sort or page change<br/>search params"] --> Deferred["useDeferredParams<br/>old rows stay, dimmed"]
    Deferred --> Page
    Form["TanStack Form + zod"] --> Mutation["Generated mutation hook<br/>customFetch normalizes decimal fields"]
    Mutation -->|"field errors"| Form
    Mutation -->|"before it settles"| Invalidation["MutationCache<br/>src/api/invalidation.ts"]
    Invalidation --> Cache
```

## API contract pipeline

```mermaid
flowchart LR
    Endpoints["Endpoints, validators, Summary classes"] --> Export["API run with --export-openapi-docs"]
    Export --> Spec["frontend/openapi.json"]
    Spec --> Orval["Orval, two projects"]
    Orval --> Hooks["src/api/generated<br/>fetchers, hooks, MSW factories, models"]
    Orval --> Zod["src/api/schemas<br/>zod schemas, limit constants"]
    Spec --> Test["Backend test compares served document with committed file"]
    Hooks --> Ci["CI client-drift job<br/>fails on any git change after just gen"]
    Zod --> Ci
```
