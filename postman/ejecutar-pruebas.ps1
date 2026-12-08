# Corre la colección de Postman contra los servicios desplegados y genera las evidencias.
# Uso (desde la carpeta backend):
#   powershell -ExecutionPolicy Bypass -File postman\ejecutar-pruebas.ps1
# Pide el correo y la contraseña de la cuenta de prueba verificada. No se guardan en ningún archivo
# del repositorio: van a un archivo temporal que se borra al terminar.
param(
  [string]$AuthUrl = 'https://nexo-abb-autenticacion.onrender.com',
  [string]$GestionUrl = 'https://nexo-abb-gestion.onrender.com',
  [string]$ReportesUrl = 'https://nexo-abb-reportes.onrender.com',
  [string]$Correo = ''
)
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
Set-Location $raiz
[Console]::OutputEncoding = [Text.Encoding]::UTF8

if (-not $Correo) { $Correo = Read-Host 'Correo de la cuenta de prueba' }
if ($env:NEXO_PASSWORD) { $password = $env:NEXO_PASSWORD }
else {
  $seguro = Read-Host 'Contraseña' -AsSecureString
  $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($seguro))
}

$id = [guid]::NewGuid().ToString('N')
$entorno = Join-Path $env:TEMP "nexo-entorno-$id.json"
$resultado = Join-Path $env:TEMP "nexo-newman-$id.json"
$coleccion = Join-Path $env:TEMP "nexo-coleccion-$id.json"
$utf8 = New-Object System.Text.UTF8Encoding($false)

try {
  Write-Host "`nDespertando los servicios (Render gratis puede tardar ~1 minuto)..." -ForegroundColor Cyan
  foreach ($u in @($AuthUrl, $GestionUrl, $ReportesUrl)) {
    try { Invoke-RestMethod -Uri "$u/" -TimeoutSec 120 | Out-Null; Write-Host "  activo: $u" }
    catch { Write-Host "  no responde: $u" -ForegroundColor Yellow }
  }

  Write-Host "`nComprobando el login de la cuenta de prueba..." -ForegroundColor Cyan
  $cuerpo = @{ correo = $Correo; password = $password } | ConvertTo-Json
  try {
    $sesion = Invoke-RestMethod -Method Post -Uri "$AuthUrl/api/auth/login" -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($cuerpo))
  } catch {
    $estado = 0; try { $estado = [int]$_.Exception.Response.StatusCode } catch {}
    if ($estado -eq 401) {
      Write-Host "  401: correo o contraseña incorrectos. Si la cuenta se creó con Google no tiene contraseña:" -ForegroundColor Red
      Write-Host "  registra una cuenta con correo y contraseña (POST /api/auth/registro o la app) y verifícala." -ForegroundColor Red
    } elseif ($estado -eq 403) {
      Write-Host "  403: la cuenta no está verificada. Verifícala con el código que llegó al correo." -ForegroundColor Red
    } else { Write-Host "  No se pudo iniciar sesión: $($_.Exception.Message)" -ForegroundColor Red }
    Write-Host "  No se ejecutaron las pruebas." -ForegroundColor Red
    return
  }
  Write-Host "  login correcto"

  $valores = @(
    @{ key = 'authUrl'; value = $AuthUrl }, @{ key = 'gestionUrl'; value = $GestionUrl },
    @{ key = 'reportesUrl'; value = $ReportesUrl }, @{ key = 'correo'; value = $Correo },
    @{ key = 'password'; value = $password }
  )
  [IO.File]::WriteAllText($entorno, (@{ name = 'temporal'; values = $valores } | ConvertTo-Json -Depth 5), $utf8)
  node postman/automaticas.mjs postman/nexo-abb.postman_collection.json $coleccion

  Write-Host "`nEjecutando la colección con newman..." -ForegroundColor Cyan
  npx -y newman@6 run $coleccion -e $entorno --timeout-request 90000 --reporters 'cli,json' --reporter-json-export $resultado
  $codigoNewman = $LASTEXITCODE

  Write-Host "`nGenerando páginas de evidencia (sin secretos)..." -ForegroundColor Cyan
  node postman/evidencias.mjs $resultado docs/evidencias/pruebas $Correo

  Write-Host "`nDescargando el reporte PDF del sistema desplegado..." -ForegroundColor Cyan
  New-Item -ItemType Directory -Force docs | Out-Null
  Invoke-WebRequest -Uri "$ReportesUrl/api/reportes/personas" -Headers @{ Authorization = "Bearer $($sesion.token)" } -OutFile docs/reporte_ejemplo.pdf -TimeoutSec 180 -UseBasicParsing
  Write-Host "  guardado: docs/reporte_ejemplo.pdf"

  if ($codigoNewman -eq 0) { Write-Host "`nListo: todas las pruebas pasaron." -ForegroundColor Green }
  else { Write-Host "`nTerminó con pruebas fallidas: revisa docs/evidencias/pruebas/00_resumen.html" -ForegroundColor Yellow }
}
finally {
  Remove-Item -Force -ErrorAction SilentlyContinue $entorno, $resultado, $coleccion
  $password = $null
}
