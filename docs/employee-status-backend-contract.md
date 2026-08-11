# Employee Status Management backend contract

The backend is intentionally limited to the **Employee Status Management** workspace. Attendance, payroll, claims, performance, recruitment, messaging, settings, and the overview dashboard retain their existing frontend mock data. All procedures require an authenticated user; profile and workflow mutations require an administrator role. The only taxpayer field persisted is the already-masked display value, never an unmasked identifier.

| Entity | Purpose | Key relationships |
| --- | --- | --- |
| `employeeProfiles` | The employee directory and profile drawer record, including contact, address, employment, and masked tax metadata. | Owns many workflow requests and audit events. |
| `employeeWorkflowRequests` | A pending, approved, or rejected transfer/promotion request. | Belongs to one profile; approval can update that profile. |
| `employeeAuditEvents` | An immutable timeline entry for a workflow submission or decision. | Belongs to one profile and may reference a workflow request. |

| Procedure | Access | Responsibility |
| --- | --- | --- |
| `employeeStatus.listEmployees` | Authenticated | Return employee profiles and their audit history for the directory and drawer. |
| `employeeStatus.createEmployee` | Admin | Persist a new employee profile. |
| `employeeStatus.updateEmployee` | Admin | Update core employee status/profile attributes. |
| `employeeStatus.listRequests` | Authenticated | Return transfer and promotion approval requests. |
| `employeeStatus.createRequest` | Admin | Create a pending request and its submitted audit event. |
| `employeeStatus.decideRequest` | Admin | Approve or reject a pending request, write a decision event, and apply approved changes to the employee profile. |

The client uses typed tRPC queries and mutations under `employeeStatus.*`. It retains its existing mock data only as a short first-load fallback until the server query resolves, so the other dashboard tabs remain independent from this backend module.
