import assert from "node:assert/strict";
import test from "node:test";
import { resolveRouteAccess } from "../../lib/auth/route-access";

test("unauthenticated visitors are only allowed on /login and redirected elsewhere", () => {
  assert.deepEqual(resolveRouteAccess("/login", null), { action: "allow" });
  assert.deepEqual(resolveRouteAccess("/", null), {
    action: "redirect",
    destination: "/login",
  });
  assert.deepEqual(resolveRouteAccess("/admin", null), {
    action: "redirect",
    destination: "/login",
  });
  assert.deepEqual(resolveRouteAccess("/learning-material", null), {
    action: "redirect",
    destination: "/login",
  });
  assert.deepEqual(resolveRouteAccess("/family-empowerment", null), {
    action: "redirect",
    destination: "/login",
  });
});

test("admin can access admin and shared routes, and is redirected from other role routes", () => {
  assert.deepEqual(resolveRouteAccess("/login", "admin"), {
    action: "redirect",
    destination: "/admin",
  });
  assert.deepEqual(resolveRouteAccess("/", "admin"), {
    action: "redirect",
    destination: "/admin",
  });
  assert.deepEqual(resolveRouteAccess("/admin", "admin"), { action: "allow" });
  assert.deepEqual(resolveRouteAccess("/manajemen-pengguna", "admin"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/pengaturan", "admin"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/learning-material/pengantar-stunting", "admin"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/stunting-screening", "admin"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/discussion", "admin"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/discussion-room", "admin"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/family-empowerment", "admin"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/learning-assessment", "admin"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/assessment-management", "admin"), {
    action: "redirect",
    destination: "/admin",
  });
  assert.deepEqual(resolveRouteAccess("/student-evaluation", "admin"), {
    action: "redirect",
    destination: "/admin",
  });
  assert.deepEqual(resolveRouteAccess("/dosen", "admin"), {
    action: "redirect",
    destination: "/admin",
  });
  assert.deepEqual(resolveRouteAccess("/mahasiswa", "admin"), {
    action: "redirect",
    destination: "/admin",
  });
  assert.deepEqual(resolveRouteAccess("/my-assessment", "admin"), {
    action: "redirect",
    destination: "/admin",
  });
});

test("dosen can access dosen routes, shared routes, and screening detail subroutes", () => {
  assert.deepEqual(resolveRouteAccess("/login", "dosen"), {
    action: "redirect",
    destination: "/dosen",
  });
  assert.deepEqual(resolveRouteAccess("/dosen", "dosen"), { action: "allow" });
  assert.deepEqual(resolveRouteAccess("/pengaturan", "dosen"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/pengaturan/profile", "dosen"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/screening-monitoring", "dosen"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/discussion-room", "dosen"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/family-empowerment", "dosen"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/discussion", "dosen"), {
    action: "redirect",
    destination: "/dosen",
  });
  assert.deepEqual(resolveRouteAccess("/assessment-management", "dosen"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/student-evaluation", "dosen"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/learning-assessment", "dosen"), {
    action: "redirect",
    destination: "/dosen",
  });
  assert.deepEqual(resolveRouteAccess("/my-assessment", "dosen"), {
    action: "redirect",
    destination: "/dosen",
  });
  assert.deepEqual(
    resolveRouteAccess("/stunting-screening/skrining-2026-002", "dosen"),
    { action: "allow" },
  );
  assert.deepEqual(
    resolveRouteAccess("/stunting-screening/skrining-2026-002/ai", "dosen"),
    { action: "allow" },
  );
  assert.deepEqual(resolveRouteAccess("/stunting-screening", "dosen"), {
    action: "redirect",
    destination: "/dosen",
  });
  assert.deepEqual(resolveRouteAccess("/stunting-screening/new", "dosen"), {
    action: "redirect",
    destination: "/dosen",
  });
  assert.deepEqual(
    resolveRouteAccess("/stunting-screening/skrining-2026-002/edit", "dosen"),
    {
      action: "redirect",
      destination: "/dosen",
    },
  );
  assert.deepEqual(resolveRouteAccess("/admin", "dosen"), {
    action: "redirect",
    destination: "/dosen",
  });
});

test("mahasiswa can access mahasiswa routes, shared routes, and stunting screening", () => {
  assert.deepEqual(resolveRouteAccess("/login", "mahasiswa"), {
    action: "redirect",
    destination: "/mahasiswa",
  });
  assert.deepEqual(resolveRouteAccess("/mahasiswa", "mahasiswa"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/pengaturan", "mahasiswa"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/stunting-screening", "mahasiswa"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/stunting-screening/new", "mahasiswa"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/discussion-room", "mahasiswa"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/family-empowerment", "mahasiswa"), {
    action: "allow",
  });
  assert.deepEqual(resolveRouteAccess("/discussion", "mahasiswa"), {
    action: "redirect",
    destination: "/mahasiswa",
  });
  assert.deepEqual(resolveRouteAccess("/my-assessment", "mahasiswa"), {
    action: "allow",
  });
  assert.deepEqual(
    resolveRouteAccess("/my-assessment/quiz-001", "mahasiswa"),
    { action: "allow" },
  );
  assert.deepEqual(resolveRouteAccess("/assessment-management", "mahasiswa"), {
    action: "redirect",
    destination: "/mahasiswa",
  });
  assert.deepEqual(resolveRouteAccess("/student-evaluation", "mahasiswa"), {
    action: "redirect",
    destination: "/mahasiswa",
  });
  assert.deepEqual(resolveRouteAccess("/learning-assessment", "mahasiswa"), {
    action: "redirect",
    destination: "/mahasiswa",
  });
  assert.deepEqual(resolveRouteAccess("/screening-monitoring", "mahasiswa"), {
    action: "redirect",
    destination: "/mahasiswa",
  });
  assert.deepEqual(resolveRouteAccess("/manajemen-pengguna", "mahasiswa"), {
    action: "redirect",
    destination: "/mahasiswa",
  });
});
