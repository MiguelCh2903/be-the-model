# Servidor local mínimo: solo entrega index.html en 127.0.0.1:8791
$page = Join-Path $PSScriptRoot 'index.html'
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://127.0.0.1:8791/')
$listener.Prefixes.Add('http://localhost:8791/')
$listener.Start()
Write-Output 'listening on http://localhost:8791/'
while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  if ($ctx.Request.Url.AbsolutePath -eq '/') {
    $bytes = [IO.File]::ReadAllBytes($page)
    $ctx.Response.ContentType = 'text/html; charset=utf-8'
    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
  } else { $ctx.Response.StatusCode = 404 }
  $ctx.Response.Close()
}
