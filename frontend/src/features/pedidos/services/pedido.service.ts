import { api } from '../../../lib/api';
import type { User } from '../../../lib/auth';
import { selectAssignedProfile } from '../../../utils/roles';
import type {
  Pedido,
  CreatePedidoRequest,
  EstimacionOrden,
  TomarPedidoRequest,
} from "../types/pedido.types";

class PedidoServiceClass {
  async list(pagina = 1, pageSize = 50): Promise<Pedido[]> {
    const q = `?pagina=${pagina}&pageSize=${pageSize}`;
    const { data } = await api.get(`/pedidos${q}`);
    if (data && Array.isArray(data.items)) return data.items as Pedido[];
    if (Array.isArray(data)) return data as Pedido[];
    return [] as Pedido[];
  }

  async estimar(idProducto: number, gramos: number): Promise<EstimacionOrden> {
    const { data } = await api.get('/pedidos/estimacion', { params: { idProducto, gramos } });
    return data;
  }

  async detail(id: number): Promise<Pedido> {
    const { data } = await api.get(`/pedidos/${id}`);
    return data;
  }

  async create(dto: CreatePedidoRequest): Promise<Pedido> {
    const { data } = await api.post('/pedidos', dto);
    return data;
  }

  async tomar(id: number, dto: TomarPedidoRequest): Promise<Pedido> {
    const { data } = await api.post(`/pedidos/${id}/tomar`, dto);
    return data;
  }

  async tomarPedido(numPedido: number): Promise<Pedido> {
    const { data: session } = await api.get<{ user: User }>('/auth/me');
    const profile = selectAssignedProfile(session.user.perfiles, localStorage.getItem('activeRole'), ['ADMINSIS', 'ADMINFAB', 'TECNICO']);
    if (!profile) throw new Error('Tu usuario no tiene un perfil habilitado para tomar órdenes.');

    const { data } = await api.post(`/pedidos/${numPedido}/tomar`, {
      mailUsuarioCocinero: session.user.mail,
      idPerfilCocinero: profile.idPerfil,
    });
    return data;
  }

  async iniciarElaboracion(numPedido: number): Promise<Pedido> {
    const { data } = await api.post(`/pedidos/${numPedido}/iniciar-elaboracion`);
    return data;
  }

  async finalizarElaboracion(
    numPedido: number,
    cantidadRealPaquetes: number,
    elaborador?: string,
    depositador?: string,
    opts?: { unidadesPorCaja?: number; idDepositoDestino?: number; diasVencimientoOverride?: number }
  ): Promise<Pedido> {
    const { data } = await api.post(`/pedidos/${numPedido}/finalizar-elaboracion`, {
      cantidadRealPaquetes,
      elaborador,
      depositador,
      ...opts,
    });
    return data;
  }

  async aprobarPedido(numPedido: number): Promise<Pedido> {
    const { data } = await api.post(`/pedidos/${numPedido}/aprobar`);
    return data;
  }

  async rechazarPedido(numPedido: number): Promise<Pedido> {
    const { data } = await api.post(`/pedidos/${numPedido}/rechazar`);
    return data;
  }

  async finalizar(id: number): Promise<Pedido> {
    const { data } = await api.post(`/pedidos/${id}/finalizar`);
    return data;
  }

  async cancelar(id: number): Promise<Pedido> {
    const { data } = await api.post(`/pedidos/${id}/cancelar`);
    return data;
  }
}

export const PedidoService = new PedidoServiceClass();
