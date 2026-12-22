import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FilePlus2, Pencil, Search, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import type { PaginatedResponse } from '../types';
import { useToast } from './ToastProvider';

export interface DataTableColumn<T> {
    key: keyof T;
    label: string;
}

export interface DataTableField<T> {
    key: keyof T;
    label: string;
    multiline?: boolean;
}

export interface DataTableFilter {
    key: string;
    label: string;
    options: Array<{ value: string; label: string }>;
}

interface CrudDataTableProps<T extends { id: number }> {
    title: string;
    singularTitle: string;
    description: string;
    endpoint: string;
    columns: DataTableColumn<T>[];
    fields: DataTableField<T>[];
    filters?: DataTableFilter[];
}

interface PageResult<T> {
    rows: T[];
    page: number;
    lastPage: number;
    total: number;
}

function CrudDataTable<T extends { id: number }>({
    title,
    singularTitle,
    description,
    endpoint,
    columns,
    fields,
    filters = [],
}: CrudDataTableProps<T>) {
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});
    const [editing, setEditing] = useState<T | null>(null);
    const [draft, setDraft] = useState<Record<string, string>>({});
    const [isCreating, setIsCreating] = useState(false);
    const queryClient = useQueryClient();
    const { notify } = useToast();
    const queryKey = [endpoint, page, search, activeFilters];

    const { data, isLoading, isError, error } = useQuery({
        queryKey,
        queryFn: async (): Promise<PageResult<T>> => {
            const response = await api.get<PaginatedResponse<T>>(endpoint, {
                params: {
                    page,
                    search: search || undefined,
                    ...Object.fromEntries(
                        filters.map(({ key }) => [key, activeFilters[key] || undefined]),
                    ),
                },
            });
            const pagination = response.data.pagination;

            return {
                rows: response.data.data,
                page: pagination.current_page,
                lastPage: pagination.last_page,
                total: pagination.total,
            };
        },
    });

    const saveMutation = useMutation({
        mutationFn: async () => {
            const payload = Object.fromEntries(
                fields.map(({ key }) => [String(key), draft[String(key)] ?? '']),
            );

            if (editing) {
                return api.put(`${endpoint}/${editing.id}`, payload);
            }

            return api.post(endpoint, payload);
        },
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: [endpoint] });
            setEditing(null);
            setIsCreating(false);
            notify(editing ? `${singularTitle} updated.` : `${singularTitle} created.`);
        },
        onError: (mutationError) => notify(getApiErrorMessage(mutationError), 'error'),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => api.delete(`${endpoint}/${id}`),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: [endpoint] });
            notify(`${singularTitle} deleted.`);
        },
        onError: (mutationError) => notify(getApiErrorMessage(mutationError), 'error'),
    });

    useEffect(() => {
        setPage(1);
    }, [search]);

    const openEditor = (row?: T) => {
        setEditing(row ?? null);
        setIsCreating(!row);
        setDraft(
            Object.fromEntries(
                fields.map(({ key }) => [
                    String(key),
                    row?.[key] == null ? '' : String(row[key]),
                ]),
            ),
        );
    };

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        saveMutation.mutate();
    };

    const isModalOpen = isCreating || editing !== null;

    return (
        <section className="panel overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                    <h2 className="text-base font-semibold text-white">{title}</h2>
                    <p className="mt-1 text-sm text-muted">{description}</p>
                </div>
                <button className="button-primary" onClick={() => openEditor()}>
                    <FilePlus2 size={16} />
                    Add {singularTitle}
                </button>
            </div>

            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="search-field">
                        <Search size={16} />
                        <input
                            aria-label={`Search ${title.toLowerCase()}`}
                            placeholder={`Search ${title.toLowerCase()}...`}
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>
                    {filters.map((filter) => (
                        <label className="filter-field" key={filter.key}>
                            <span className="sr-only">{filter.label}</span>
                            <select
                                className="form-input !min-h-[37px] !w-auto !py-0 text-xs"
                                value={activeFilters[filter.key] ?? ''}
                                onChange={(event) => {
                                    setActiveFilters((current) => ({
                                        ...current,
                                        [filter.key]: event.target.value,
                                    }));
                                    setPage(1);
                                }}
                            >
                                {filter.options.map((option) => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                            </select>
                        </label>
                    ))}
                </div>
                <span className="text-xs text-muted">
                    {data ? `${data.total} total records` : 'Loading records…'}
                </span>
            </div>

            {isError ? (
                <div className="m-5 rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-sm text-rose-200">
                    Could not load {title.toLowerCase()}: {getApiErrorMessage(error)}
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="data-table">
                        <thead>
                            <tr>
                                {columns.map((column) => <th key={String(column.key)}>{column.label}</th>)}
                                <th className="w-24 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                Array.from({ length: 5 }, (_, index) => (
                                    <tr key={index}>
                                        {columns.map((column) => (
                                            <td key={String(column.key)}>
                                                <div className="skeleton h-4 w-3/4" />
                                            </td>
                                        ))}
                                        <td />
                                    </tr>
                                ))
                            ) : data?.rows.length ? (
                                data.rows.map((row) => (
                                    <tr key={row.id}>
                                        {columns.map((column) => (
                                            <td key={String(column.key)}>
                                                <span className="line-clamp-1">
                                                    {String(row[column.key] ?? '—')}
                                                </span>
                                            </td>
                                        ))}
                                        <td>
                                            <div className="flex justify-end gap-1">
                                                <button
                                                    className="icon-button"
                                                    onClick={() => openEditor(row)}
                                                    aria-label={`Edit ${String(row[columns[0].key])}`}
                                                >
                                                    <Pencil size={15} />
                                                </button>
                                                <button
                                                    className="icon-button text-rose-300 hover:bg-rose-400/10"
                                                    onClick={() => {
                                                        if (window.confirm(`Delete this ${singularTitle.toLowerCase()}? This cannot be undone.`)) {
                                                            deleteMutation.mutate(row.id);
                                                        }
                                                    }}
                                                    aria-label={`Delete ${String(row[columns[0].key])}`}
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td className="py-12 text-center text-sm text-muted" colSpan={columns.length + 1}>
                                        No matching records.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="flex items-center justify-between border-t border-white/10 px-5 py-4 sm:px-6">
                <p className="text-xs text-muted">
                    Page {data?.page ?? page} of {data?.lastPage ?? 1}
                </p>
                <div className="flex gap-2">
                    <button
                        className="button-secondary"
                        disabled={!data || page <= 1}
                        onClick={() => setPage((current) => Math.max(1, current - 1))}
                    >
                        Previous
                    </button>
                    <button
                        className="button-secondary"
                        disabled={!data || page >= data.lastPage}
                        onClick={() => setPage((current) => current + 1)}
                    >
                        Next
                    </button>
                </div>
            </div>

            {isModalOpen && (
                <div className="modal-backdrop" onMouseDown={(event) => {
                    if (event.target === event.currentTarget) {
                        setIsCreating(false);
                        setEditing(null);
                    }
                }}>
                    <section
                        className="modal-card"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="resource-modal-title"
                    >
                        <h2 id="resource-modal-title" className="text-lg font-semibold text-white">
                            {editing ? `Edit ${singularTitle}` : `Create ${singularTitle}`}
                        </h2>
                        <p className="mt-1 text-sm text-muted">Changes are saved to the admin API.</p>
                        <form className="mt-6 space-y-4" onSubmit={submit}>
                            {fields.map((field) => (
                                <label className="form-label" key={String(field.key)}>
                                    <span>{field.label}</span>
                                    {field.multiline ? (
                                        <textarea
                                            className="form-input min-h-24"
                                            value={draft[String(field.key)] ?? ''}
                                            onChange={(event) => setDraft((current) => ({
                                                ...current,
                                                [String(field.key)]: event.target.value,
                                            }))}
                                        />
                                    ) : (
                                        <input
                                            className="form-input"
                                            required
                                            value={draft[String(field.key)] ?? ''}
                                            onChange={(event) => setDraft((current) => ({
                                                ...current,
                                                [String(field.key)]: event.target.value,
                                            }))}
                                        />
                                    )}
                                </label>
                            ))}
                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    className="button-secondary"
                                    type="button"
                                    onClick={() => {
                                        setIsCreating(false);
                                        setEditing(null);
                                    }}
                                >
                                    Cancel
                                </button>
                                <button className="button-primary" type="submit" disabled={saveMutation.isPending}>
                                    {saveMutation.isPending ? 'Saving…' : 'Save changes'}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}
        </section>
    );
}

export default CrudDataTable;
