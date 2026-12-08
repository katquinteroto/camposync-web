"use client";

import { useState, type FormEvent } from "react";
import {
  Field,
  FormError,
  MutationNotice,
  cardClass,
  formMessage,
  inputClass,
  primaryButtonClass,
} from "@/components/api-state";
import { useWrite } from "@/components/use-write";
import {
  UNIT_LABELS,
  UNITS,
  createCategory,
  createProduct,
  createWarehouse,
  type UnitOfMeasure,
} from "@/lib/api/inventory";
import {
  readCategoryCreate,
  readProductCreate,
  readWarehouseCreate,
} from "@/lib/inventory-form";

export function CatalogSection({ ready }: { ready: boolean }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">
        El contrato solo permite crear categorías, insumos y bodegas. No hay consulta de esos
        catálogos. Las existencias y el kárdex sí se leen por bodega. Cada alta viaja con X-Farm-ID
        y una X-Idempotency-Key estable.
      </p>
      <CategoryForm ready={ready} />
      <ProductForm ready={ready} />
      <WarehouseForm ready={ready} />
    </div>
  );
}

function CategoryForm({ ready }: { ready: boolean }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createCategory);
  const created = create.isSuccess ? create.data : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError("Falta el token o la finca activa.");
      return;
    }
    try {
      const body = readCategoryCreate(name, description);
      setFormError(null);
      create.mutate(body);
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">Categoría</h2>
      <p className="text-sm">POST /inventory/categories.</p>
      <Field label="Nombre">
        <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Descripción, si aplica">
        <input value={description} onChange={(event) => setDescription(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : "inventory-session"}
        className={primaryButtonClass}
      >
        {create.isPending ? "Enviando…" : "Crear categoría"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={created ? `Categoría creada: ${created.name}. Id ${created.id}.` : null}
      />
    </form>
  );
}

function ProductForm({ ready }: { ready: boolean }) {
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [unit, setUnit] = useState<UnitOfMeasure>("KG");
  const [ingredient, setIngredient] = useState("");
  const [withholdingDays, setWithholdingDays] = useState("0");
  const [minStock, setMinStock] = useState("0");
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createProduct);
  const created = create.isSuccess ? create.data : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError("Falta el token o la finca activa.");
      return;
    }
    try {
      const body = readProductCreate({
        categoryId,
        name,
        unit,
        ingredient,
        withholdingDays,
        minStock,
      });
      setFormError(null);
      create.mutate(body);
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">Insumo</h2>
      <p className="text-sm">
        POST /inventory/products. El periodo de retiro y el mínimo de stock quedan en el insumo.
      </p>
      <Field label="Id de la categoría">
        <input value={categoryId} onChange={(event) => setCategoryId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Nombre">
        <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Unidad">
        <select value={unit} onChange={(event) => setUnit(event.target.value as UnitOfMeasure)} className={inputClass}>
          {UNITS.map((code) => (
            <option key={code} value={code}>
              {UNIT_LABELS[code]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Ingrediente activo, si aplica">
        <input value={ingredient} onChange={(event) => setIngredient(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Días de retiro">
        <input value={withholdingDays} onChange={(event) => setWithholdingDays(event.target.value)} inputMode="numeric" autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Mínimo de stock">
        <input value={minStock} onChange={(event) => setMinStock(event.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : "inventory-session"}
        className={primaryButtonClass}
      >
        {create.isPending ? "Enviando…" : "Crear insumo"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={
          created
            ? `Insumo creado: ${created.name}. Id ${created.id}. Retiro ${created.withholding_period_days} días. Mínimo ${created.min_stock_threshold}.`
            : null
        }
      />
    </form>
  );
}

function WarehouseForm({ ready }: { ready: boolean }) {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const create = useWrite(createWarehouse);
  const created = create.isSuccess ? create.data : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (create.isPending) return;
    if (!ready) {
      setFormError("Falta el token o la finca activa.");
      return;
    }
    try {
      const body = readWarehouseCreate(name, location);
      setFormError(null);
      create.mutate(body);
    } catch (error) {
      setFormError(formMessage(error));
    }
  }

  return (
    <form className={cardClass} onSubmit={submit}>
      <h2 className="text-lg font-semibold">Bodega</h2>
      <p className="text-sm">POST /inventory/warehouses, ligada a la finca de X-Farm-ID.</p>
      <Field label="Nombre">
        <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label="Ubicación, si aplica">
        <input value={location} onChange={(event) => setLocation(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : "inventory-session"}
        className={primaryButtonClass}
      >
        {create.isPending ? "Enviando…" : "Crear bodega"}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={created ? `Bodega creada: ${created.name}. Id ${created.id}.` : null}
      />
    </form>
  );
}
