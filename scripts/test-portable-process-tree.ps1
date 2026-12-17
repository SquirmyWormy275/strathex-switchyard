# This test imports only the verifier's own function definitions. It never
# loads a bundle, inspects real unowned processes, or starts a provider.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$file = Join-Path (Split-Path $PSScriptRoot -Parent) 'deployment/windows/Test-B122PortableBundle.ps1'
$tokens = $null
$errors = $null
$ast = [Management.Automation.Language.Parser]::ParseFile($file,[ref]$tokens,[ref]$errors)
if ($errors.Count) { throw ($errors | Out-String) }
$definitions = $ast.FindAll({ param($node)
  $node -is [Management.Automation.Language.FunctionDefinitionAst] -and
    $node.Name -match '^([A-Za-z]+)-B122Portable'
}, $false)
foreach ($definition in $definitions) {
  . ([scriptblock]::Create($definition.Extent.Text))
}
function Assert-Condition([bool]$Value, [string]$Message) {
  if (-not $Value) { throw $Message }
}
function Assert-Refusal([scriptblock]$Action,[string]$Expected) {
  try { & $Action } catch {
    if ($_.Exception.Message -notmatch $Expected) { throw }
    return
  }
  throw "Expected refusal matching $Expected"
}
$clock = [datetime]::Parse('2026-01-01T00:00:00Z').ToUniversalTime()
function New-ProcessRow([int]$Id,[int]$Parent,[int]$Seconds) {
  [pscustomobject]@{ ProcessId=$Id; ParentProcessId=$Parent; CreationDate=$clock.AddSeconds($Seconds) }
}
$root = New-ProcessRow 100 99 20
$child = New-ProcessRow 200 100 21
$grandchild = New-ProcessRow 300 200 22
$stale = New-ProcessRow 400 100 19
$earlyBelowChild = New-ProcessRow 500 200 20
$staleDescendant = New-ProcessRow 600 400 24
$sameMicrosecond = New-ProcessRow 700 100 20
$script:rows = @($root,$child,$grandchild,$stale,$earlyBelowChild,$staleDescendant,$sameMicrosecond)
$script:queryError = $false
function Get-CimInstance([string]$ClassName,[string]$Filter,[string]$ErrorAction) {
  if ($script:queryError) { throw 'snapshot read failed' }
  if ($Filter) {
    $matchId = [int]($Filter -replace '^ProcessId = ','')
    return $script:rows | Where-Object { $_.ProcessId -eq $matchId }
  }
  return $script:rows
}
$inventory = @{}
$launch = [pscustomobject]@{ Id=100; StartTime=$root.CreationDate.AddTicks(3) }
Initialize-B122PortableProcessTree -Inventory $inventory -Process $launch
Add-B122PortableProcessTree -Inventory $inventory -RootProcessId 100
$ids = ($inventory.Values.processId | Sort-Object) -join ','
Assert-Condition ($ids -ceq '100,200,300,700') "Wrong process membership on recycled parent ID: $ids"


$ownedChild = @($inventory.Values | Where-Object { $_.processId -eq 200 })[0]
# No new membership below a missing root, even with its previous PID in rows.
$script:rows = @($child,(New-ProcessRow 800 100 30),(New-ProcessRow 900 200 31))
Add-B122PortableProcessTree -Inventory $inventory -RootProcessId 100
Assert-Condition (($inventory.Values.processId | Sort-Object) -join ',' -ceq '100,200,300,700,900') 'A missing root must not hide retained descendants or authorize new ones.'
$script:rows = @((New-ProcessRow 100 99 41),(New-ProcessRow 200 99 42),(New-ProcessRow 800 100 45),(New-ProcessRow 910 200 44))
Add-B122PortableProcessTree -Inventory $inventory -RootProcessId 100
Assert-Condition ($inventory.Count -eq 5) 'A new parent incarnation acquired unowned descendants.'
Assert-Condition (-not (Test-B122PortableProcessIdentityAlive $ownedChild)) 'Reused child PID reported live.'
$script:rows = @()
Assert-Condition (-not (Test-B122PortableProcessIdentityAlive $ownedChild)) 'Exited process reported live.'
Assert-Refusal { Add-B122PortableProcessTree -Inventory @{} -RootProcessId 100 } 'launched root'
Assert-Refusal { Initialize-B122PortableProcessTree -Inventory $inventory -Process $launch } 'fresh inventory'
$script:rows = @($root,$root)
Assert-Refusal { Add-B122PortableProcessTree -Inventory $inventory -RootProcessId 100 } 'Ambiguous'
$script:rows = @($root,(New-ProcessRow 200 100 25))
$script:rows[1].CreationDate = $null
Assert-Refusal { Add-B122PortableProcessTree -Inventory $inventory -RootProcessId 100 } 'unavailable'
Assert-Refusal { Test-B122PortableProcessIdentityAlive $ownedChild } 'unavailable'
Assert-Refusal { Invoke-B122PortableExactTreeKill $ownedChild } 'unavailable'
$script:queryError = $true
Assert-Refusal { Add-B122PortableProcessTree -Inventory $inventory -RootProcessId 100 } 'snapshot read failed'
Assert-Refusal { Test-B122PortableProcessIdentityAlive $ownedChild } 'snapshot read failed'
Assert-Refusal { Invoke-B122PortableExactTreeKill $ownedChild } 'snapshot read failed'
$script:queryError = $false

# Launch our own short-lived idle fixture. A matching mocked snapshot but
# mismatched native handle must refuse termination. Then use the actual birth.
$fixture = New-Object Diagnostics.Process
$started = $false
try {
  $fixture.StartInfo.FileName = (Get-Process -Id $PID).Path
  $fixture.StartInfo.Arguments = '-NoProfile -NonInteractive -NoLogo -Command "Start-Sleep -Seconds 45"'
  $fixture.StartInfo.UseShellExecute = $false
  $fixture.StartInfo.CreateNoWindow = $true
  if (-not $fixture.Start()) { throw 'Could not start private cleanup fixture.' }
  $started = $true
  $owned = @{}
  Initialize-B122PortableProcessTree -Inventory $owned -Process $fixture
  $actual = @($owned.Values)[0]
  $earlier = $fixture.StartTime.AddSeconds(-60)
  $falseIdentity = [pscustomobject]@{ processId=$fixture.Id; createdAt=(ConvertTo-B122PortableCreationTime $earlier) }
  $script:rows = @([pscustomobject]@{ ProcessId=$fixture.Id; ParentProcessId=$PID; CreationDate=$earlier })
  Invoke-B122PortableExactTreeKill $falseIdentity
  Assert-Condition (-not $fixture.WaitForExit(250)) 'Stale native birth was allowed to kill the fixture.'
  $script:rows[0].CreationDate = $fixture.StartTime
  if ($env:OS -eq 'Windows_NT') {
    Remove-Item -LiteralPath 'Function:Get-CimInstance'
    Assert-Condition (Test-B122PortableProcessIdentityAlive $actual) 'Native Win32_Process date does not identify our own fixture.'
  }
  Invoke-B122PortableExactTreeKill $actual
  Assert-Condition ($fixture.WaitForExit(10000)) 'Verified fixture remained alive.'
} finally {
  if ($started -and -not $fixture.HasExited) { $fixture.Kill() }
  $fixture.Dispose()
}
Write-Output 'Portable process identity tests passed, including stale parent, orphan, query failure and owned fixture cleanup.'
