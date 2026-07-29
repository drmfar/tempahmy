# 03 — Room CRUD (Admin)

**What to build:** An Admin can add, edit, and delete Rooms. Each Room has name, image, location, capacity, facilities, status, notes, and operating hours. The Admin sees a Room management page with a list of all Rooms and forms for create/edit.

**Blocked by:** 02 — Google Auth Login

**Status:** ready-for-agent

- [ ] Create Room management page accessible only to Admin role
- [ ] Build Room list view showing all Rooms with key details
- [ ] Build "Add Room" form with fields: name, image upload, location, capacity, facilities, status, notes, operating hours
- [ ] Build "Edit Room" form pre-filled with existing Room data
- [ ] Implement delete Room with confirmation dialog
- [ ] Set up RLS policies: only Admin can create/update/delete Rooms; all authenticated users can read
- [ ] Validate all form inputs with Zod
- [ ] Handle image upload to Supabase Storage
- [ ] Test CRUD operations work correctly
