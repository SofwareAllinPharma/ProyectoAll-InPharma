import { Request, Response } from 'express';
import { PreciosInsumoService } from '../services/preciosInsumo.service';

const service = new PreciosInsumoService();

export class PreciosInsumoController {
  async listByInsumo(req: Request, res: Response) {
    try {
      res.json(await service.listByInsumo(req.params.id === undefined ? undefined : Number(req.params.id)));
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  async setNuevoPrecio(req: Request, res: Response) {
    try {
      res.status(201).json(await service.setNuevoPrecio(Number(req.params.id), req.body));
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  async setPrecioUsd(req: Request, res: Response) {
    try {
      res.status(201).json(await service.setNuevoPrecio(Number(req.params.id), { ...req.body, moneda: 'USD' }));
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  modificarVigente(accion: 'referencia' | 'cerrar') {
    return async (req: Request, res: Response) => {
      try {
        res.json(await service.modificarVigente(Number(req.params.id), Number(req.params.precioId), accion));
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Precio inválido' });
      }
    };
  }

  async deletePrecio(req: Request, res: Response) {
    try {
      await service.deletePrecio(Number(req.params.id), Number(req.params.precioId));
      res.status(204).send();
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }
}
