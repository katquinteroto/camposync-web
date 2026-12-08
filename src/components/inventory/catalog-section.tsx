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
import { inventoryCopy } from "@/lib/copy/inventory";
import { shellCopy } from "@/lib/copy/shell";

export function CatalogSection({ ready }: { ready: boolean }) {
  return (
    <div className="grid gap-4">
      <p className="text-sm">{inventoryCopy.elContratoSoloPermiteCrearCategorias}</p>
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
      setFormError(shellCopy.missingSession);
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
      <h2 className="text-lg font-semibold">{inventoryCopy.categoria}</h2>
      <p className="text-sm">{inventoryCopy.postInventoryCategories}</p>
      <Field label={inventoryCopy.nombre}>
        <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={inventoryCopy.descripcionSiAplica}>
        <input value={description} onChange={(event) => setDescription(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : "inventory-session"}
        className={primaryButtonClass}
      >
        {create.isPending ? shellCopy.sending : inventoryCopy.crearCategoria}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={created ? `${inventoryCopy.categoriaCreada}${created.name}${inventoryCopy.id}${created.id}.` : null}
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
      setFormError(shellCopy.missingSession);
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
      <h2 className="text-lg font-semibold">{inventoryCopy.insumo}</h2>
      <p className="text-sm">{inventoryCopy.postInventoryProductsElPeriodoDe}</p>
      <Field label={inventoryCopy.idDeLaCategoria}>
        <input value={categoryId} onChange={(event) => setCategoryId(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={inventoryCopy.nombre}>
        <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={inventoryCopy.unidad}>
        <select value={unit} onChange={(event) => setUnit(event.target.value as UnitOfMeasure)} className={inputClass}>
          {UNITS.map((code) => (
            <option key={code} value={code}>
              {UNIT_LABELS[code]}
            </option>
          ))}
        </select>
      </Field>
      <Field label={inventoryCopy.ingredienteActivoSiAplica}>
        <input value={ingredient} onChange={(event) => setIngredient(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={inventoryCopy.diasDeRetiro}>
        <input value={withholdingDays} onChange={(event) => setWithholdingDays(event.target.value)} inputMode="numeric" autoComplete="off" className={inputClass} />
      </Field>
      <Field label={inventoryCopy.minimoDeStock}>
        <input value={minStock} onChange={(event) => setMinStock(event.target.value)} inputMode="decimal" autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : "inventory-session"}
        className={primaryButtonClass}
      >
        {create.isPending ? shellCopy.sending : inventoryCopy.crearInsumo}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={
          created
            ? `${inventoryCopy.insumoCreado}${created.name}${inventoryCopy.id}${created.id}${inventoryCopy.retiro}${created.withholding_period_days}${inventoryCopy.diasMinimo}${created.min_stock_threshold}.`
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
      setFormError(shellCopy.missingSession);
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
      <h2 className="text-lg font-semibold">{inventoryCopy.bodega}</h2>
      <p className="text-sm">{inventoryCopy.postInventoryWarehousesLigadaALa}</p>
      <Field label={inventoryCopy.nombre}>
        <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <Field label={inventoryCopy.ubicacionSiAplica}>
        <input value={location} onChange={(event) => setLocation(event.target.value)} autoComplete="off" className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={!ready || create.isPending}
        aria-describedby={ready ? undefined : "inventory-session"}
        className={primaryButtonClass}
      >
        {create.isPending ? shellCopy.sending : inventoryCopy.crearBodega}
      </button>
      <FormError message={formError} />
      <MutationNotice
        pending={create.isPending}
        paused={create.isPaused}
        error={create.isError ? create.error : null}
        success={created ? `${inventoryCopy.bodegaCreada}${created.name}${inventoryCopy.id}${created.id}.` : null}
      />
    </form>
  );
}
