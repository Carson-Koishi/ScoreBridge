param([Parameter(Mandatory=$true)][string]$InputFile,[Parameter(Mandatory=$true)][string]$RunName,[int]$TimeoutSeconds=180)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$base=Join-Path $root 'qa-results/phase8a/audiveris'
$inputPath=(Resolve-Path $InputFile).Path
if($RunName -notmatch '^[a-zA-Z0-9_-]+$'){throw 'Unsafe RunName'}
$run=Join-Path $base "runs/$RunName"
if(Test-Path $run){throw 'Run already exists; preserve evidence with a new RunName'}
New-Item -ItemType Directory -Force $run,(Join-Path $run 'home'),(Join-Path $run 'output') | Out-Null
Copy-Item -LiteralPath $inputPath -Destination (Join-Path $run ([IO.Path]::GetFileName($inputPath)))
$inputPath=Join-Path $run ([IO.Path]::GetFileName($inputPath))
$java=Join-Path $base 'runtime/Audiveris/runtime/bin/java.exe'
$app=Join-Path $base 'runtime/Audiveris/app'
$arguments=@('-Xms256m','-Xmx2g',('-Duser.home='+ (Join-Path $run 'home')),'-Djava.awt.headless=true','-Dfile.encoding=UTF-8','--add-exports=java.desktop/sun.awt.image=ALL-UNNAMED','--enable-native-access=ALL-UNNAMED','-cp',($app+'\*;'+$app),'Audiveris','-batch','-transcribe','-export','-output',(Join-Path $run 'output'),'--',$inputPath)
$quoted=($arguments | ForEach-Object { '"'+$_+'"' }) -join ' '
[ordered]@{executable=$java;arguments=$arguments;input=$inputPath;inputSha256=(Get-FileHash $inputPath).Hash;timeoutSeconds=$TimeoutSeconds;heapMaximumBytes=2147483648;startedUtc=[DateTime]::UtcNow.ToString('o')} | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $run 'command.json') -Encoding UTF8
$watch=[Diagnostics.Stopwatch]::StartNew()
$pi=New-Object Diagnostics.ProcessStartInfo
$pi.FileName=$java;$pi.Arguments=$quoted;$pi.WorkingDirectory=$app;$pi.UseShellExecute=$false;$pi.CreateNoWindow=$true;$pi.RedirectStandardOutput=$true;$pi.RedirectStandardError=$true
$pi.EnvironmentVariables['APPDATA']=(Join-Path $run 'home')
$pi.EnvironmentVariables['LOCALAPPDATA']=(Join-Path $run 'home')
$p=New-Object Diagnostics.Process
$p.StartInfo=$pi
$p.Start() | Out-Null
$stdoutTask=$p.StandardOutput.ReadToEndAsync();$stderrTask=$p.StandardError.ReadToEndAsync()
$peak=0L;$timeout=$false
while(-not $p.HasExited){$p.Refresh(); if($p.PeakWorkingSet64 -gt $peak){$peak=$p.PeakWorkingSet64};if($watch.Elapsed.TotalSeconds -ge $TimeoutSeconds){$timeout=$true;$p.Kill();break};Start-Sleep -Milliseconds 200}
$p.WaitForExit();$watch.Stop()
$stdoutTask.Result | Set-Content (Join-Path $run 'stdout.txt') -Encoding UTF8
$stderrTask.Result | Set-Content (Join-Path $run 'stderr.txt') -Encoding UTF8
[ordered]@{run=$RunName;exitCode=$p.ExitCode;timedOut=$timeout;durationSeconds=$watch.Elapsed.TotalSeconds;peakWorkingSetBytes=$peak;memoryScope='Java process peak working set (OS counter, excludes descendants)';finishedUtc=[DateTime]::UtcNow.ToString('o');outputs=@(Get-ChildItem (Join-Path $run 'output') -Recurse -File | ForEach-Object {[ordered]@{path=$_.FullName;bytes=$_.Length;sha256=(Get-FileHash $_.FullName).Hash}})} | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $run 'result.json') -Encoding UTF8
Get-Content (Join-Path $run 'result.json')



