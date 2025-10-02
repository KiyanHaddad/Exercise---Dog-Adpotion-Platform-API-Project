# Fail fast for unexpected errors
$ErrorActionPreference = 'Stop'
$base = "http://localhost:3000"

$aliceUser = "alice"
$bobUser   = "bob"
$pw        = "password123"

Write-Host "== Dog Adoption Platform API Full Test =="

# 1) Health
Write-Host "`n[1] Health Check"
(Invoke-WebRequest -Uri "$base/health").Content

# 2) Register Alice (skip if already exists)
Write-Host "`n[2] Register $aliceUser"
$regAliceBody = @"
{
  "username": "$aliceUser",
  "password": "$pw"
}
"@
try {
  $regAlice = Invoke-WebRequest -Uri "$base/api/auth/register" -Method POST -Body $regAliceBody -ContentType "application/json"
  $regAlice.Content
} catch {
  if ($_.Exception.Response.StatusCode.value__ -eq 409) {
    Write-Host "User $aliceUser already exists, skipping register."
  } else { throw }
}

# 3) Register Bob (skip if already exists)
Write-Host "`n[3] Register $bobUser"
$regBobBody = @"
{
  "username": "$bobUser",
  "password": "$pw"
}
"@
try {
  $regBob = Invoke-WebRequest -Uri "$base/api/auth/register" -Method POST -Body $regBobBody -ContentType "application/json"
  $regBob.Content
} catch {
  if ($_.Exception.Response.StatusCode.value__ -eq 409) {
    Write-Host "User $bobUser already exists, skipping register."
  } else { throw }
}

# 4) Login Alice
Write-Host "`n[4] Login $aliceUser"
$loginAliceBody = @"
{
  "username": "$aliceUser",
  "password": "$pw"
}
"@
$loginAlice = (Invoke-WebRequest -Uri "$base/api/auth/login" -Method POST -Body $loginAliceBody -ContentType "application/json").Content | ConvertFrom-Json
$tokenAlice = $loginAlice.token
Write-Host "Alice token acquired."

# 5) Login Bob
Write-Host "`n[5] Login $bobUser"
$loginBobBody = @"
{
  "username": "$bobUser",
  "password": "$pw"
}
"@
$loginBob = (Invoke-WebRequest -Uri "$base/api/auth/login" -Method POST -Body $loginBobBody -ContentType "application/json").Content | ConvertFrom-Json
$tokenBob = $loginBob.token
Write-Host "Bob token acquired."

$headersAlice = @{ Authorization = "Bearer $tokenAlice" }
$headersBob   = @{ Authorization = "Bearer $tokenBob" }

# 6) Alice creates a dog
Write-Host "`n[6] Alice Creates Dog"
$dogCreateBody = @'
{
  "name": "Rex",
  "description": "Friendly pup"
}
'@
$dogCreated = (Invoke-WebRequest -Uri "$base/api/dogs" -Method POST -Headers $headersAlice -Body $dogCreateBody -ContentType "application/json").Content | ConvertFrom-Json
$dogId = $dogCreated._id
Write-Host "Dog created with id: $dogId"

# 7) Alice tries to adopt own dog (expect 403)
Write-Host "`n[7] Alice Attempts to Adopt Own Dog (Expect 403)"
try {
  $null = Invoke-WebRequest -Uri "$base/api/dogs/$dogId/adopt" -Method POST -Headers $headersAlice -Body '{"thankYouMessage":"Thanks!"}' -ContentType "application/json"
  Write-Host "Unexpected: Alice adoption succeeded (should be 403)."
} catch {
  Write-Host "Got status: $($_.Exception.Response.StatusCode.value__) (OK if 403)"
}

# 8) Bob adopts Alice's dog
Write-Host "`n[8] Bob Adopts Dog"
$adoptedDog = (Invoke-WebRequest -Uri "$base/api/dogs/$dogId/adopt" -Method POST -Headers $headersBob -Body '{"thankYouMessage":"Thanks for caring!"}' -ContentType "application/json").Content
$adoptedDog | Out-String | Write-Host

# 9) Bob tries to adopt again (expect 409)
Write-Host "`n[9] Bob Tries to Adopt Again (Expect 409)"
try {
  $null = Invoke-WebRequest -Uri "$base/api/dogs/$dogId/adopt" -Method POST -Headers $headersBob -Body '{"thankYouMessage":"Second try!"}' -ContentType "application/json"
  Write-Host "Unexpected: second adoption succeeded (should be 409)."
} catch {
  Write-Host "Got status: $($_.Exception.Response.StatusCode.value__) (OK if 409)"
}

# 10) Alice tries to delete adopted dog (expect 409)
Write-Host "`n[10] Alice Tries to Delete Adopted Dog (Expect 409)"
try {
  $null = Invoke-WebRequest -Uri "$base/api/dogs/$dogId" -Method DELETE -Headers $headersAlice
  Write-Host "Unexpected: delete succeeded (should be 409)."
} catch {
  Write-Host "Got status: $($_.Exception.Response.StatusCode.value__) (OK if 409)"
}

# 11) Alice lists her dogs
Write-Host "`n[11] Alice Lists Her Dogs"
$mineAlice = (Invoke-WebRequest -Uri "$base/api/dogs/me?status=adopted&page=1&limit=10" -Method GET -Headers $headersAlice).Content
$mineAlice | Out-String | Write-Host

# 12) Bob lists his adoptions
Write-Host "`n[12] Bob Lists His Adoptions"
$mineBob = (Invoke-WebRequest -Uri "$base/api/dogs/me/adopted?page=1&limit=10" -Method GET -Headers $headersBob).Content
$mineBob | Out-String | Write-Host

Write-Host "`n== Done =="
