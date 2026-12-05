# Inicia todo el backend en tu PC, cada parte en su propia ventana.
# Uso (desde la carpeta backend):  powershell -ExecutionPolicy Bypass -File .\iniciar-local.ps1
$raiz = $PSScriptRoot

function Abrir-Ventana($titulo, $carpeta, $comando) {
  if (-not (Test-Path (Join-Path $carpeta 'node_modules'))) {
    Write-Host "Instalando dependencias de $titulo..."
    Push-Location $carpeta; npm install --no-audit --no-fund; Pop-Location
  }
  Start-Process powershell -WorkingDirectory $carpeta -ArgumentList '-NoExit', '-Command', "`$Host.UI.RawUI.WindowTitle = '$titulo'; $comando"
}

# Si los .env apuntan a la base de prueba local, primero se inicia esa base
$envAuth = Join-Path $raiz 'srv-autenticacion\.env'
if ((Test-Path $envAuth) -and (Select-String -Path $envAuth -Pattern '^DATABASE_URL=.*127\.0\.0\.1' -Quiet)) {
  Abrir-Ventana 'db-local' (Join-Path $raiz 'db-local') 'npm start'
  Write-Host 'Esperando a la base de prueba...'
  Start-Sleep -Seconds 6
}

foreach ($srv in 'srv-gestion', 'srv-autenticacion', 'srv-reportes') {
  Abrir-Ventana $srv (Join-Path $raiz $srv) 'npm run dev'
}

Write-Host ''
Write-Host 'Listo. Revisa las ventanas:'
Write-Host '  gestion        http://localhost:3000'
Write-Host '  autenticacion  http://localhost:3001'
Write-Host '  reportes       http://localhost:3002'
