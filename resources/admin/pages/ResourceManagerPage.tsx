import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, FilePlus2, Pencil, Search, Trash2 } from 'lucide-react';
import { useParams } from 'react-router-dom';
import api, { getApiErrorMessage } from '../api/client';
import { useToast } from '../components/ToastProvider';

type FieldKind = 'text' | 'textarea' | 'number' | 'select' | 'checkbox' | 'file';
type SearchMode = 'server' | 'client' | 'none';
type DraftValue = string | boolean | File | null;

interface ResourceField {
    key: string;
    label: string;
    kind?: FieldKind;
    required?: boolean;
    accept?: string;
    options?: Array<{ value: string; label: string }>;
}

interface ResourceColumn {
    key: string;
    label: string;
    kind?: 'image' | 'boolean' | 'status';
}

interface ResourceConfig {
    title: string;
    singular: string;
    description: string;
    endpoint: string;
    search: SearchMode;
    columns: ResourceColumn[];
    fields: ResourceField[];
}

interface ResourceRow {
    id: number;
    [key: string]: unknown;
}

interface ResourceIndex {
    data?: ResourceRow[];
    pagination?: {
        current_page?: number;
        last_page?: number;
        total?: number;
    };
    current_page?: number;
    last_page?: number;
    total?: number;
}

interface ResourcePage {
    rows: ResourceRow[];
    page: number;
    lastPage: number;
    total: number;
    serverPaginated: boolean;
}

const pageSize = 20;

const resources: Record<string, ResourceConfig> = {
    posts: {
        title: 'Posts',
        singular: 'Post',
        description: 'Create and publish posts for the public site.',
        endpoint: '/admin/posts',
        search: 'none',
        columns: [
            { key: 'title', label: 'Title' },
            { key: 'category_id', label: 'Category ID' },
            { key: 'status', label: 'Status', kind: 'status' },
            { key: 'views_count', label: 'Views' },
        ],
        fields: [
            { key: 'title', label: 'Title', required: true },
            { key: 'category_id', label: 'Category ID (optional)', kind: 'number' },
            { key: 'content', label: 'Content', kind: 'textarea', required: true },
            { key: 'image', label: 'Cover image (optional)', kind: 'file', accept: 'image/*' },
            {
                key: 'status',
                label: 'Publication status',
                kind: 'select',
                required: true,
                options: [
                    { value: 'draft', label: 'Draft' },
                    { value: 'published', label: 'Published' },
                ],
            },
        ],
    },
    banners: {
        title: 'Banners',
        singular: 'Banner',
        description: 'Upload banner images and control their order and visibility.',
        endpoint: '/admin/banners',
        search: 'client',
        columns: [
            { key: 'image', label: 'Image', kind: 'image' },
            { key: 'order', label: 'Order' },
            { key: 'is_active', label: 'Visibility', kind: 'boolean' },
        ],
        fields: [
            { key: 'image', label: 'Image', kind: 'file', accept: 'image/*', required: true },
            { key: 'order', label: 'Display order', kind: 'number' },
            { key: 'is_active', label: 'Active', kind: 'checkbox' },
        ],
    },
    'banner-texts': {
        title: 'Banner text',
        singular: 'Banner text',
        description: 'Manage text shown in the public banner area.',
        endpoint: '/admin/banner-texts',
        search: 'client',
        columns: [
            { key: 'text', label: 'Text' },
            { key: 'is_active', label: 'Visibility', kind: 'boolean' },
        ],
        fields: [
            { key: 'text', label: 'Text', kind: 'textarea', required: true },
            { key: 'is_active', label: 'Active', kind: 'checkbox' },
        ],
    },
    'pig-vaccines': {
        title: 'Pig vaccines',
        singular: 'Pig vaccine',
        description: 'Maintain the pig vaccine schedule displayed to the public.',
        endpoint: '/admin/pig-vaccines',
        search: 'server',
        columns: [
            { key: 'disease_en', label: 'Disease' },
            { key: 'vaccine_type_en', label: 'Vaccine type' },
            { key: 'name_mm', label: 'Myanmar name' },
            { key: 'target_stages', label: 'Target stages' },
        ],
        fields: [
            { key: 'disease_en', label: 'Disease (English)', required: true },
            { key: 'vaccine_type_en', label: 'Vaccine type (English)' },
            { key: 'name_mm', label: 'Name (Myanmar)', required: true },
            { key: 'target_stages', label: 'Target stages', required: true },
        ],
    },
    'layer-vaccines': {
        title: 'Layer vaccines',
        singular: 'Layer vaccine',
        description: 'Maintain the layer vaccine schedule displayed to the public.',
        endpoint: '/admin/layer-vaccines',
        search: 'server',
        columns: [
            { key: 'disease_en', label: 'Disease' },
            { key: 'vaccine_type_en', label: 'Vaccine type' },
            { key: 'name_mm', label: 'Myanmar name' },
            { key: 'target_stages', label: 'Target stages' },
        ],
        fields: [
            { key: 'disease_en', label: 'Disease (English)', required: true },
            { key: 'vaccine_type_en', label: 'Vaccine type (English)' },
            { key: 'name_mm', label: 'Name (Myanmar)', required: true },
            { key: 'target_stages', label: 'Target stages', required: true },
        ],
    },
    products: {
        title: 'Products',
        singular: 'Product',
        description: 'Manage product information, guidance, images, and availability.',
        endpoint: '/admin/products',
        search: 'server',
        columns: [
            { key: 'name_en', label: 'Name' },
            { key: 'name_mm', label: 'Myanmar name' },
            { key: 'status', label: 'Status', kind: 'status' },
            { key: 'image', label: 'Image', kind: 'image' },
        ],
        fields: [
            { key: 'name_en', label: 'Name (English)', required: true },
            { key: 'name_mm', label: 'Name (Myanmar)', required: true },
            { key: 'composition', label: 'Composition', kind: 'textarea' },
            { key: 'indications_chicken', label: 'Indications (chicken)', kind: 'textarea' },
            { key: 'indications_pig', label: 'Indications (pig)', kind: 'textarea' },
            { key: 'indications_cow', label: 'Indications (cow)', kind: 'textarea' },
            { key: 'dosage_chicken', label: 'Dosage (chicken)', kind: 'textarea' },
            { key: 'dosage_pig', label: 'Dosage (pig)', kind: 'textarea' },
            { key: 'dosage_cow', label: 'Dosage (cow)', kind: 'textarea' },
            { key: 'packaging', label: 'Packaging', kind: 'textarea' },
            { key: 'storage', label: 'Storage instructions', kind: 'textarea' },
            { key: 'special_features', label: 'Special features', kind: 'textarea' },
            { key: 'image', label: 'Product image (optional)', kind: 'file', accept: 'image/*' },
            {
                key: 'status',
                label: 'Availability',
                kind: 'select',
                required: true,
                options: [
                    { value: 'active', label: 'Active' },
                    { value: 'inactive', label: 'Inactive' },
                ],
            },
        ],
    },
};

function initialDraft(fields: ResourceField[], row?: ResourceRow): Record<string, DraftValue> {
    return Object.fromEntries(fields.map((field) => {
        if (field.kind === 'checkbox') {
            return [field.key, row ? Boolean(row[field.key]) : true];
        }

        if (field.kind === 'file') {
            return [field.key, null];
        }

        return [field.key, row?.[field.key] == null ? '' : String(row[field.key])];
    }));
}

function makePayload(fields: ResourceField[], draft: Record<string, DraftValue>): Record<string, unknown> | FormData {
    const hasFile = fields.some((field) => draft[field.key] instanceof File);

    if (hasFile) {
        const formData = new FormData();

        fields.forEach((field) => {
            const value = draft[field.key];
            if (value instanceof File) {
                formData.append(field.key, value);
            } else if (field.kind === 'checkbox') {
                formData.append(field.key, value ? '1' : '0');
            } else if (value !== null && value !== '') {
                formData.append(field.key, String(value));
            }
        });

        return formData;
    }

    return Object.fromEntries(fields
        .filter((field) => field.kind !== 'file')
        .map((field) => {
            const value = draft[field.key];
            if (field.kind === 'checkbox') {
                return [field.key, Boolean(value)];
            }
            if (field.kind === 'number') {
                return [field.key, value === '' || value === null ? null : Number(value)];
            }

            return [field.key, value ?? ''];
        }));
}

function getCellValue(value: unknown): string {
    if (value === null || value === undefined || value === '') {
        return '—';
    }

    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }

    if (Array.isArray(value)) {
        return value.map(getCellValue).join(', ');
    }

    return '—';
}

export default function ResourceManagerPage() {
    const { resourceKey = '' } = useParams();
    const config = resources[resourceKey];
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState<ResourceRow | null>(null);
    const [creating, setCreating] = useState(false);
    const [viewingId, setViewingId] = useState<number | null>(null);
    const [draft, setDraft] = useState<Record<string, DraftValue>>({});
    const queryClient = useQueryClient();
    const { notify } = useToast();

    const query = useQuery({
        queryKey: ['admin-resource', resourceKey, page, search],
        enabled: Boolean(config),
        queryFn: async (): Promise<ResourcePage> => {
            if (!config) {
                throw new Error('This resource is not available.');
            }

            const params: Record<string, string | number> = { per_page: pageSize };
            if (config.search === 'server' && search.trim()) {
                params.search = search.trim();
            }

            const response = await api.get<ResourceIndex>(config.endpoint, { params });
            const body = response.data;
            const rows = Array.isArray(body.data) ? body.data : [];
            const pageNumber = body.pagination?.current_page ?? body.current_page;
            const lastPageNumber = body.pagination?.last_page ?? body.last_page;
            const totalNumber = body.pagination?.total ?? body.total;
            const serverPaginated = typeof pageNumber === 'number';

            return {
                rows,
                page: pageNumber ?? 1,
                lastPage: lastPageNumber ?? 1,
                total: totalNumber ?? rows.length,
                serverPaginated,
            };
        },
    });

    const saveMutation = useMutation({
        mutationFn: async () => {
            if (!config) {
                throw new Error('This resource is not available.');
            }

            const payload = makePayload(config.fields, draft);
            if (editing) {
                if (payload instanceof FormData) {
                    payload.append('_method', 'PUT');
                    return api.post(`${config.endpoint}/${editing.id}`, payload);
                }

                return api.put(`${config.endpoint}/${editing.id}`, payload);
            }

            return api.post(config.endpoint, payload);
        },
        onSuccess: () => {
            if (!config) {
                return;
            }
            void queryClient.invalidateQueries({ queryKey: ['admin-resource', resourceKey] });
            setCreating(false);
            setEditing(null);
            notify(`${config.singular} saved.`);
        },
        onError: (error) => notify(getApiErrorMessage(error), 'error'),
    });

    const detailQuery = useQuery({
        queryKey: ['admin-resource-detail', resourceKey, viewingId],
        enabled: Boolean(config && viewingId !== null),
        queryFn: async () => {
            if (!config || viewingId === null) {
                throw new Error('No record selected.');
            }
            const response = await api.get<{ data: ResourceRow }>(`${config.endpoint}/${viewingId}`);
            return response.data.data;
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => {
            if (!config) {
                throw new Error('This resource is not available.');
            }
            return api.delete(`${config.endpoint}/${id}`);
        },
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ['admin-resource', resourceKey] });
            notify(`${config?.singular ?? 'Record'} deleted.`);
        },
        onError: (error) => notify(getApiErrorMessage(error), 'error'),
    });

    useEffect(() => setPage(1), [search, resourceKey]);

    const visibleRows = useMemo(() => {
        if (!query.data || !config || query.data.serverPaginated || config.search !== 'client') {
            return query.data?.rows ?? [];
        }

        const filtered = query.data.rows.filter((row) =>
            config.columns.some((column) =>
                getCellValue(row[column.key]).toLowerCase().includes(search.trim().toLowerCase()),
            ),
        );
        const start = (page - 1) * pageSize;
        return filtered.slice(start, start + pageSize);
    }, [config, page, query.data, search]);

    const clientPageCount = useMemo(() => {
        if (!query.data || !config || query.data.serverPaginated || config.search !== 'client') {
            return query.data?.lastPage ?? 1;
        }

        const filteredCount = query.data.rows.filter((row) =>
            config.columns.some((column) =>
                getCellValue(row[column.key]).toLowerCase().includes(search.trim().toLowerCase()),
            ),
        ).length;
        return Math.max(1, Math.ceil(filteredCount / pageSize));
    }, [config, query.data, search]);

    if (!config) {
        return (
            <section className="panel p-6">
                <h2 className="font-semibold text-white">Unknown resource</h2>
                <p className="mt-2 text-sm text-muted">This admin resource is not configured.</p>
            </section>
        );
    }

    const isModalOpen = creating || editing !== null;
    const currentPage = query.data?.serverPaginated ? query.data.page : page;
    const lastPage = query.data?.serverPaginated ? query.data.lastPage : clientPageCount;
    const total = query.data?.serverPaginated ? query.data.total : query.data?.rows.length ?? 0;

    const openEditor = (row?: ResourceRow) => {
        setEditing(row ?? null);
        setCreating(!row);
        setDraft(initialDraft(config.fields, row));
    };

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        saveMutation.mutate();
    };

    return (
        <section className="panel overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                    <h2 className="text-base font-semibold text-white">{config.title}</h2>
                    <p className="mt-1 text-sm text-muted">{config.description}</p>
                </div>
                <button className="button-primary" onClick={() => openEditor()}>
                    <FilePlus2 size={16} />
                    Add {config.singular}
                </button>
            </div>

            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                {config.search !== 'none' ? (
                    <label className="search-field">
                        <Search size={16} />
                        <input
                            aria-label={`Search ${config.title.toLowerCase()}`}
                            placeholder={`Search ${config.title.toLowerCase()}...`}
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </label>
                ) : <span />}
                <span className="text-xs text-muted">
                    {query.data ? `${total} total records` : 'Loading records…'}
                </span>
            </div>

            {query.isError ? (
                <div className="m-5 rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-sm text-rose-200">
                    Could not load {config.title.toLowerCase()}: {getApiErrorMessage(query.error)}
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="data-table">
                        <thead>
                            <tr>
                                {config.columns.map((column) => <th key={column.key}>{column.label}</th>)}
                                <th className="w-24 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {query.isLoading ? (
                                Array.from({ length: 5 }, (_, index) => (
                                    <tr key={index}>
                                        {config.columns.map((column) => (
                                            <td key={column.key}><div className="skeleton h-4 w-3/4" /></td>
                                        ))}
                                        <td />
                                    </tr>
                                ))
                            ) : visibleRows.length ? (
                                visibleRows.map((row) => (
                                    <tr key={row.id}>
                                        {config.columns.map((column) => {
                                            const value = row[column.key];
                                            return (
                                                <td key={column.key}>
                                                    {column.kind === 'image' && typeof value === 'string' && value ? (
                                                        <img className="h-10 w-14 rounded-md object-cover" src={value} alt="" loading="lazy" />
                                                    ) : column.kind === 'boolean' ? (
                                                        <span className={`status-pill ${value ? '' : 'trend-down'}`}>
                                                            {value ? 'Active' : 'Inactive'}
                                                        </span>
                                                    ) : column.kind === 'status' ? (
                                                        <span className="status-pill">{getCellValue(value)}</span>
                                                    ) : (
                                                        <span className="line-clamp-1">{getCellValue(value)}</span>
                                                    )}
                                                </td>
                                            );
                                        })}
                                        <td>
                                            <div className="flex justify-end gap-1">
                                                <button
                                                    className="icon-button"
                                                    aria-label={`View ${config.singular}`}
                                                    onClick={() => setViewingId(row.id)}
                                                >
                                                    <Eye size={15} />
                                                </button>
                                                <button
                                                    className="icon-button"
                                                    aria-label={`Edit ${config.singular}`}
                                                    onClick={() => openEditor(row)}
                                                >
                                                    <Pencil size={15} />
                                                </button>
                                                <button
                                                    className="icon-button text-rose-300 hover:bg-rose-400/10"
                                                    aria-label={`Delete ${config.singular}`}
                                                    onClick={() => {
                                                        if (window.confirm(`Delete this ${config.singular.toLowerCase()}? This cannot be undone.`)) {
                                                            deleteMutation.mutate(row.id);
                                                        }
                                                    }}
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td className="py-12 text-center text-sm text-muted" colSpan={config.columns.length + 1}>
                                        No matching records.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="flex items-center justify-between border-t border-white/10 px-5 py-4 sm:px-6">
                <p className="text-xs text-muted">Page {currentPage} of {lastPage}</p>
                <div className="flex gap-2">
                    <button className="button-secondary" disabled={!query.data || page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
                        Previous
                    </button>
                    <button className="button-secondary" disabled={!query.data || page >= lastPage} onClick={() => setPage((value) => Math.min(lastPage, value + 1))}>
                        Next
                    </button>
                </div>
            </div>

            {isModalOpen && (
                <div className="modal-backdrop" onMouseDown={(event) => {
                    if (event.target === event.currentTarget) {
                        setCreating(false);
                        setEditing(null);
                    }
                }}>
                    <section
                        className="modal-card max-h-[90vh] w-full max-w-2xl overflow-y-auto"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="resource-editor-title"
                    >
                        <h2 id="resource-editor-title" className="text-lg font-semibold text-white">
                            {editing ? `Edit ${config.singular}` : `Create ${config.singular}`}
                        </h2>
                        <p className="mt-1 text-sm text-muted">Changes are saved to the admin API.</p>
                        <form className="mt-6 space-y-4" onSubmit={submit}>
                            {config.fields.map((field) => (
                                <label className="form-label" key={field.key}>
                                    {field.kind === 'checkbox' ? (
                                        <span className="flex items-center gap-3">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(draft[field.key])}
                                                onChange={(event) => setDraft((current) => ({
                                                    ...current,
                                                    [field.key]: event.target.checked,
                                                }))}
                                            />
                                            {field.label}
                                        </span>
                                    ) : (
                                        <>
                                            <span>{field.label}</span>
                                            {field.kind === 'textarea' ? (
                                                <textarea
                                                    className="form-input min-h-24"
                                                    required={field.required}
                                                    value={String(draft[field.key] ?? '')}
                                                    onChange={(event) => setDraft((current) => ({
                                                        ...current,
                                                        [field.key]: event.target.value,
                                                    }))}
                                                />
                                            ) : field.kind === 'select' ? (
                                                <select
                                                    className="form-input"
                                                    required={field.required}
                                                    value={String(draft[field.key] ?? '')}
                                                    onChange={(event) => setDraft((current) => ({
                                                        ...current,
                                                        [field.key]: event.target.value,
                                                    }))}
                                                >
                                                    <option value="">Select…</option>
                                                    {field.options?.map((option) => (
                                                        <option key={option.value} value={option.value}>{option.label}</option>
                                                    ))}
                                                </select>
                                            ) : field.kind === 'file' ? (
                                                <>
                                                    <input
                                                        className="form-input"
                                                        type="file"
                                                        accept={field.accept}
                                                        required={Boolean(field.required && !editing)}
                                                        onChange={(event) => setDraft((current) => ({
                                                            ...current,
                                                            [field.key]: event.target.files?.[0] ?? null,
                                                        }))}
                                                    />
                                                    {editing && <span className="text-[11px] text-muted">Leave empty to keep the current file.</span>}
                                                </>
                                            ) : (
                                                <input
                                                    className="form-input"
                                                    type={field.kind === 'number' ? 'number' : 'text'}
                                                    min={field.kind === 'number' ? 0 : undefined}
                                                    required={field.required}
                                                    value={String(draft[field.key] ?? '')}
                                                    onChange={(event) => setDraft((current) => ({
                                                        ...current,
                                                        [field.key]: event.target.value,
                                                    }))}
                                                />
                                            )}
                                        </>
                                    )}
                                </label>
                            ))}
                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    className="button-secondary"
                                    type="button"
                                    onClick={() => {
                                        setCreating(false);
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

            {viewingId !== null && (
                <div className="modal-backdrop" onMouseDown={(event) => {
                    if (event.target === event.currentTarget) {
                        setViewingId(null);
                    }
                }}>
                    <section className="modal-card max-h-[90vh] w-full max-w-2xl overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="resource-detail-title">
                        {detailQuery.isLoading ? (
                            <div className="space-y-3">
                                <div className="skeleton h-6 w-1/2" />
                                <div className="skeleton h-4 w-full" />
                                <div className="skeleton h-4 w-4/5" />
                            </div>
                        ) : detailQuery.isError ? (
                            <p className="form-error">Could not load this record: {getApiErrorMessage(detailQuery.error)}</p>
                        ) : detailQuery.data ? (
                            <>
                                <h2 id="resource-detail-title" className="text-lg font-semibold text-white">
                                    {config.singular} details
                                </h2>
                                <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                                    {config.fields.map((field) => {
                                        const value = detailQuery.data[field.key];
                                        return (
                                            <div className={field.kind === 'textarea' ? 'sm:col-span-2' : ''} key={field.key}>
                                                <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">{field.label}</dt>
                                                <dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-200">
                                                    {field.kind === 'file' && typeof value === 'string' && value ? (
                                                        <a className="text-sky-200 underline" href={value} target="_blank" rel="noreferrer">Open image</a>
                                                    ) : field.kind === 'checkbox' ? (
                                                        value ? 'Active' : 'Inactive'
                                                    ) : getCellValue(value)}
                                                </dd>
                                            </div>
                                        );
                                    })}
                                </dl>
                                <div className="mt-6 flex justify-end">
                                    <button className="button-secondary" onClick={() => setViewingId(null)}>Close</button>
                                </div>
                            </>
                        ) : null}
                    </section>
                </div>
            )}
        </section>
    );
}
