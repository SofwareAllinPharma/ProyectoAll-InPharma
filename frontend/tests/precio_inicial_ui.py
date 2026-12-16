"""Smoke de formularios React contra API simulada. No toca PostgreSQL."""
from os import getenv
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

base = 'http://127.0.0.1:5187'
proveedores, insumos, precios = [], [], []
usuario = dict(mail='demo@example.invalid', name='Demo', roles=['ADMINFAB'],
               perfiles=[dict(idPerfil=2, nombre='Fábrica', role='ADMINFAB')])

def api(route):
    req = route.request
    url = urlsplit(req.url)
    if req.url.startswith(base + '/'):
        return route.continue_()
    if url.hostname != '127.0.0.1':
        return route.abort()
    datos = {'/auth/me': {'user': usuario}, '/proveedores': proveedores,
             '/insumos': insumos, '/insumos/precios': precios}.get(url.path, [])
    if req.method == 'POST':
        dto = req.post_data_json
        if url.path == '/proveedores':
            nuevo = dict(dto, id=len(proveedores)+1, activo=True)
            proveedores.append(nuevo)
            if len(proveedores) == 1:
                return route.abort()  # El servidor insertó y se perdió la respuesta.
            datos = nuevo
        elif url.path == '/insumos':
            assert dto['precioInicial'] == dict(idProveedor=1, moneda='USD', precioPorKg=1.2345, esReferencia=True)
            datos = dict(dto, id=1)
            insumos.append(datos)
            precios.append(dict(dto['precioInicial'], id=1, idInsumo=1, activo=True,
                                proveedor=proveedores[0], insumo=dict(id=1, nombre=dto['nombre'], activo=True),
                                fechaDesde='2026-12-16T13:00:00Z'))
        elif url.path == '/insumos/1/precios/usd':
            assert dto == dict(idProveedor=2, moneda='USD', precioPorKg=0.5, esReferencia=False)
            datos = dict(precios[0], **dto, id=2, proveedor=proveedores[1])
            precios.append(datos)
        else:
            raise AssertionError(url.path)
    route.fulfill(json=datos, headers={'Access-Control-Allow-Origin': base})

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=getenv('AIP_CHROMIUM_PATH'))
    page = browser.new_page()
    page.set_default_timeout(5000)
    page.route('**/*', api)
    page.add_init_script("localStorage.setItem('accessToken','synthetic')")
    page.goto(base+'/adminfab/insumos', wait_until='networkidle')
    def click(label):
        page.get_by_role('button', name=label, exact=True).click()
    click('Agregar Insumo')
    page.locator('#insumo-form input[name=nombre]').fill('Base demo')
    page.get_by_label('Cargar precio inicial').check()
    click('Nuevo proveedor')
    page.get_by_placeholder('Nombre del proveedor').fill('Andes')
    click('Crear proveedor')
    page.get_by_text('No se pudo confirmar el guardado.', exact=False).wait_for()
    click('Crear proveedor')
    page.get_by_text('El proveedor ya figura', exact=False).wait_for()
    page.locator('form').filter(has=page.get_by_placeholder('Nombre del proveedor')).get_by_text('Cancelar').click()
    assert len(proveedores) == 1 and not insumos
    page.locator('[name=idProveedor]').select_option('1')
    page.locator('[name=precioPorKg]').fill('1.2345')
    click('Crear Insumo')
    page.get_by_text('Base demo', exact=False).first.wait_for()
    assert len(insumos) == 1
    page.goto(base+'/adminfab/precios?insumo=1', wait_until='networkidle')
    page.get_by_text('Sin cotización blue disponible', exact=False).wait_for()
    click('Cargar precio')
    click('Nuevo proveedor')
    page.get_by_placeholder('Nombre del proveedor').fill('Centro')
    click('Crear proveedor')
    expect(page.locator('[name=idProveedor]')).to_have_value('2')
    page.locator('[name=precioPorKg]').fill('0.5')
    click('Guardar precio')
    page.get_by_text('Usar como referencia', exact=True).wait_for()
    assert len(precios) == 2
    browser.close()
    print('PASS · alta, reintento, segundo precio y falta de cotización (API simulada)')
