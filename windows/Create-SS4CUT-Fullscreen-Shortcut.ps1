param(
    [string]$SiteUrl,
    [string]$ShortcutDirectory = [Environment]::GetFolderPath('DesktopDirectory'),
    [string]$ProfileDirectory = (Join-Path $env:LOCALAPPDATA 'SS4CUT\Chrome')
)

$ErrorActionPreference = 'Stop'

if (-not $SiteUrl) {
    $SiteUrl = Read-Host 'Paste the SS4CUT website address'
}

$address = $null
if (-not [Uri]::TryCreate($SiteUrl.Trim(), [UriKind]::Absolute, [ref]$address) -or
    ($address.Scheme -ne 'https' -and -not ($address.Scheme -eq 'http' -and $address.IsLoopback)) -or
    $address.UserInfo) {
    throw 'Enter the HTTPS address of the SS4CUT website.'
}

$chrome = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe"
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
if (-not $chrome) {
    throw 'Google Chrome must be installed to create this shortcut.'
}

$profile = [IO.Path]::GetFullPath($ProfileDirectory).TrimEnd('\')
$launchUrl = [UriBuilder]::new($address)
$query = $launchUrl.Query.TrimStart('?')
if ($query) { $query += '&' }
$launchUrl.Query = $query + 'fullscreen=1'

$shell = New-Object -ComObject WScript.Shell
$linkPath = Join-Path $ShortcutDirectory 'SS4CUT Fullscreen.lnk'
$link = $shell.CreateShortcut($linkPath)
$link.TargetPath = $chrome
$link.Arguments = '--user-data-dir="{0}" --disable-background-mode --no-first-run --start-fullscreen --new-window "{1}"' -f $profile, $launchUrl.Uri.AbsoluteUri
$link.WorkingDirectory = Split-Path -Parent $chrome
$link.Description = 'Open SS4CUT in full screen'
$link.Save()
Write-Output $linkPath
