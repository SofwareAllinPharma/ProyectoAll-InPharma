"""Ensayo integrado local. Fórmula, producto, orden y movimientos por API, consulta y cambio de referencia en navegador."""
import json, os, time
from pathlib import Path
from playwright.sync_api import sync_playwright

api = 'http://127.0.0.1:4407'
base = 'http://127.0.0.1:5178'
login = json.loads(Path(os.environ['AIP_DEMO_LOGIN_FILE']).read_text())
assert login['mail'].endswith('@example.invalid')
tag = str(int(time.time()))[-5:]
out = Path(os.getenv('AIP_OUT', '/private/tmp/aip-video')) / tag
out.mkdir(parents=True)
print(out, flush=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('AIP_CHROMIUM_PATH'))
    context = browser.new_context(record_video_dir=out, viewport={'width':1440,'height':900},
                                  record_video_size={'width':1440,'height':900})
    page = context.new_page()
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith((api+'/', base+'/')) else r.abort())
    page.set_default_timeout(20000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(base+'/auth/login')
    page.get_by_label('Email',exact=True).fill(login['mail'])
    page.get_by_label('Contraseña',exact=True).fill(login['password'])
    page.get_by_role('button', name='Ingresar',exact=True).click()
    page.wait_for_url('**/perfiles')
    page.get_by_text('Administrador de Fábrica', exact=True).click()
    page.wait_for_url('**/adminfab**')
    token = page.evaluate("localStorage.getItem('accessToken')")
    def request(route, data=None):
        res = page.request.fetch(api+route,method='POST' if data is not None else 'GET',
            headers={'Authorization':'Bearer '+token},data=data)
        assert res.ok, (route,res.status,res.text()[:400])
        return res.json()
    def show(route, expected):
        page.goto(base+'/adminfab/'+route,wait_until='networkidle')
        body = page.locator('body').inner_text()
        assert expected in body, (route,body[:600])
        page.wait_for_timeout(1200)
    def click(label):
        page.get_by_role('button',name=label,exact=True).click()
    a = request('/proveedores',{'nombre':'Andes '+tag})
    show('proveedores',a['nombre'])
    page.goto(base+'/adminfab/insumos',wait_until='networkidle')
    click('Agregar Insumo')
    page.locator('#insumo-form input[name=nombre]').fill('Base '+tag)
    page.get_by_label('Cargar precio inicial').check()
    page.locator('[name=idProveedor]').select_option(str(a['id']))
    page.locator('[name=precioPorKg]').fill('2')
    page.wait_for_timeout(1300)
    with page.expect_response(lambda r:r.url==api+'/insumos' and r.request.method=='POST') as created:
        click('Crear Insumo')
    assert created.value.ok, created.value.text()
    m = created.value.json()
    show('insumos',m['nombre'])
    show('precios?insumo='+str(m['id']),a['nombre'])
    click('Cargar precio')
    click('Nuevo proveedor')
    page.get_by_placeholder('Nombre del proveedor').fill('Centro '+tag)
    with page.expect_response(lambda r:r.url==api+'/proveedores' and r.request.method=='POST') as saved:
        click('Crear proveedor')
    b = saved.value.json()
    page.locator('[name=precioPorKg]').fill('4')
    page.wait_for_timeout(1300)
    click('Guardar precio')
    page.get_by_text('Usar como referencia',exact=True).first.wait_for()
    page.wait_for_timeout(900)
    def elegir(nombre):
        page.locator('tr').filter(has_text=nombre).get_by_text('Usar como referencia').click()
        page.wait_for_timeout(800)
        with page.expect_response(lambda r: r.url.endswith('/referencia') and r.request.method=='PUT') as event:
            page.get_by_role('button',name='Confirmar',exact=True).click()
        assert event.value.ok
        page.wait_for_timeout(1200)
    elegir(b['nombre'])
    f = request('/formulas',dict(nombre='Mezcla '+tag,esProtegida=False,
        insumos=[dict(idInsumo=m['id'],cantidadInsumo=40)]))
    show('formulas',f['nombre'])
    prod = request('/productos',dict(nombreComercial='Envase '+tag,idFormula=f['id'],
        cantPorcionesAportadas=2.5,diasVencimiento=90))
    pid = prod['idProducto']
    show('productos',prod['nombreComercial'])
    order = request('/pedidos',dict(idProducto=pid,paquetes=5))
    path = '/pedidos/'+str(order['numPedido'])
    assert order['estimacion']['totalArs']==2000, order['estimacion']
    show(path[1:],b['nombre'])
    for label, ext in [('PDF','pdf'),('Word','docx')]:
        page.get_by_role('button',name='Exportar').click()
        with page.expect_download() as download:
            page.get_by_role('button',name='Descargar '+label).click()
        download.value.save_as(out/('orden.'+ext))
    show('precios?insumo='+str(m['id']),a['nombre'])
    elegir(a['nombre'])
    assert request(path)['estimacion']==order['estimacion']
    show(path[1:],b['nombre'])
    request(path+'/tomar',{})
    request(path+'/finalizar-elaboracion',dict(cantidadRealPaquetes=5,unidadesPorCaja=5,
        elaborador='Demo uno',depositador='Demo dos'))
    for dep in [1,2,3]:
        if dep>1:
            request('/lotes/traslado',dict(idDepositoOrigen=dep-1,idDepositoDestino=dep,
                idProducto=pid,cantidadCajas=1,responsableEnvio='Demo uno',responsableRecepcion='Demo dos'))
        def stock():
            return next(x for x in request('/lotes/stock/deposito/'+str(dep)) if x['idProducto']==pid)
        assert stock()['totalUnidades']==5
        show('depositos/'+str(dep),prod['nombreComercial'])
    request('/lotes/egreso',dict(idDeposito=3,idProducto=pid,unidades=1,motivo='VENTA_MOSTRADOR'))
    assert stock()['totalUnidades']==4
    show('depositos/3',prod['nombreComercial'])
    assert not errors, errors
    context.close()
    page.video.save_as(out / 'recorrido.webm')
    browser.close()
    print('PASS', tag)
