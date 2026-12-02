# Smoke-test every authenticated portal route with a signed demo cookie.
# Usage: powershell -File scripts\portal-smoke.ps1 (server must run on $Base)
param([string]$Base = "http://localhost:4321")

$cookies = @{}
Import-Csv -Delimiter "`t" -Header user,cookie -Path .data\demo-cookies.tsv |
  ForEach-Object { $cookies[$_.user] = $_.cookie }

$shared = @(
  "/portal", "/portal/cases", "/portal/cases/new", "/portal/hearings",
  "/portal/notifications", "/portal/messages", "/portal/messages/new",
  "/portal/draft", "/portal/drafts", "/portal/draft/templates",
  "/portal/virtual-services", "/portal/virtual-services/judges",
  "/portal/profile", "/portal/payments", "/portal/apply",
  "/portal/applications", "/portal/assistance", "/portal/assistance/new"
)

$rolePages = @{
  "u-reg-acc" = @(
    "/portal/registrar", "/portal/registrar/notices", "/portal/registrar/notices/new",
    "/portal/registrar/reminders", "/portal/cause-list",
    "/portal/cases/cs-0001", "/portal/cases/cs-0002", "/portal/cases/EJ-2026-000001"
  )
  "u-admin" = @(
    "/portal/admin", "/portal/admin/audit", "/portal/admin/users",
    "/portal/admin/invitations", "/portal/admin/case-types", "/portal/admin/content",
    "/portal/admin/courts", "/portal/admin/directory", "/portal/admin/judgments",
    "/portal/admin/featured", "/portal/admin/payments", "/portal/chief-justice",
    "/portal/registrar/notices", "/portal/registrar/reminders", "/portal/cause-list"
  )
  "u-judge" = @("/portal/judge", "/portal/cases/cs-0002")
  "u-staff-1" = @(
    "/portal/staff", "/portal/staff/hearings", "/portal/staff/assistance",
    "/portal/staff/applications", "/portal/cases/cs-0002"
  )
  "u-party-efua" = @(
    "/portal/cases/cs-0002", "/portal/messages/cv-1", "/portal/assistance/asr-1",
    "/portal/applications", "/portal/payments"
  )
  "u-lawyer" = @("/portal/lawyer/profile", "/portal/lawyer/featured", "/portal/cases/cs-0002")
}

$failures = 0
foreach ($user in $cookies.Keys) {
  $pages = @($shared) + @($rolePages[$user])
  foreach ($pg in $pages) {
    $code = curl.exe -s -o NUL -w "%{http_code}" -H "Cookie: ejustice_session=$($cookies[$user])" "$Base$pg"
    if ($code -eq "500") {
      $failures += 1
      Write-Output "500  $user  $pg"
    }
  }
  Write-Output "-- $user swept ($(($pages | Measure-Object).Count) routes)"
}
Write-Output "TOTAL 500s: $failures"
