# ADC R&D Hub (HTML/CSS/JS)

A simple, single-page app that implements the workflow in your field-trip report: **Projects → Sprints → Tasks → Prototypes → Test Runs → Status Report**.

## New: User Authentication (no backend)
- **Register / Login / Logout** using browser storage.
- Passwords are **salted + hashed with SHA-256** using the Web Crypto API (still not production-grade security, but fine for a demo).
- **Role-based actions**: only **MANAGER** can delete items. Others can create/edit.
- Demo accounts (auto-created on first load):
  - Manager — username: `manager`, password: `admin123`
  - Developer — username: `developer`, password: `dev123`
  - Researcher — username: `researcher`, password: `res123`
- To register as **Manager**, use manager code: `MANAGER-2025`.


