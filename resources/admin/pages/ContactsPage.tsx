import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Eye, FilePlus2, Pencil, Search, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import { useToast } from '../components/ToastProvider';

interface ContactRecord {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    subject: string | null;
    message: string;
    is_read: boolean;
    created_at: string;
}

interface ContactDraft {
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    is_read: boolean;
}

interface ContactIndex {
    data: ContactRecord[];
    current_page: number;
    last_page: number;
    total: number;
}

const pageSize = 20;

export default function ContactsPage() {
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [readFilter, setReadFilter] = useState('');
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [editing, setEditing] = useState<ContactRecord | null>(null);
    const [creating, setCreating] = useState(false);
    const [draft, setDraft] = useState<ContactDraft>({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: '',
        is_read: false,
    });
    const queryClient = useQueryClient();
    const { notify } = useToast();

    const contactsQuery = useQuery({
        queryKey: ['admin-contacts', page, search, readFilter],
        queryFn: async () => {
            const response = await api.get<ContactIndex>('/admin/contacts', {
                params: {
                    page,
                    per_page: pageSize,
                    search: search.trim() || undefined,
                    is_read: readFilter || undefined,
                },
            });
            return response.data;
        },
    });

    const detailQuery = useQuery({
        queryKey: ['admin-contact', selectedId],
        enabled: selectedId !== null,
        queryFn: async () => {
            if (selectedId === null) {
                throw new Error('No contact selected.');
            }
            const response = await api.get<{ data: ContactRecord }>(`/admin/contacts/${selectedId}`);
            return response.data.data;
        },
    });

    const markReadMutation = useMutation({
        mutationFn: (id: number) => api.post(`/admin/contacts/${id}/read`),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ['admin-contacts'] });
            void queryClient.invalidateQueries({ queryKey: ['admin-contact'] });
            notify('Contact marked as read.');
        },
        onError: (error) => notify(getApiErrorMessage(error), 'error'),
    });

    const saveMutation = useMutation({
        mutationFn: () => {
            const payload = editing
                ? draft
                : {
                    name: draft.name,
                    email: draft.email,
                    phone: draft.phone || null,
                    subject: draft.subject || null,
                    message: draft.message,
                };
            return editing
                ? api.put(`/admin/contacts/${editing.id}`, payload)
                : api.post('/admin/contacts', payload);
        },
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ['admin-contacts'] });
            setCreating(false);
            setEditing(null);
            notify(editing ? 'Contact updated.' : 'Contact created.');
        },
        onError: (error) => notify(getApiErrorMessage(error), 'error'),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: number) => api.delete(`/admin/contacts/${id}`),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ['admin-contacts'] });
            setSelectedId(null);
            notify('Contact deleted.');
        },
        onError: (error) => notify(getApiErrorMessage(error), 'error'),
    });

    const openEditor = (contact?: ContactRecord) => {
        setEditing(contact ?? null);
        setCreating(!contact);
        setDraft({
            name: contact?.name ?? '',
            email: contact?.email ?? '',
            phone: contact?.phone ?? '',
            subject: contact?.subject ?? '',
            message: contact?.message ?? '',
            is_read: contact?.is_read ?? false,
        });
    };

    const submitContact = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        saveMutation.mutate();
    };

    return (
        <section className="panel overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                    <h2 className="text-base font-semibold text-white">Contact messages</h2>
                    <p className="mt-1 text-sm text-muted">Review public enquiries, mark them as read, or manage records.</p>
                </div>
                <button className="button-primary" onClick={() => openEditor()}>
                    <FilePlus2 size={16} /> Add contact
                </button>
            </div>

            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex flex-col gap-2 sm:flex-row">
                    <label className="search-field">
                        <Search size={16} />
                        <input
                            aria-label="Search contact messages"
                            placeholder="Search contacts..."
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                        />
                    </label>
                    <select
                        className="form-input !min-h-[37px] !w-auto !py-0 text-xs"
                        aria-label="Filter by read status"
                        value={readFilter}
                        onChange={(event) => {
                            setReadFilter(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">All messages</option>
                        <option value="false">Unread</option>
                        <option value="true">Read</option>
                    </select>
                </div>
                <span className="text-xs text-muted">
                    {contactsQuery.data ? `${contactsQuery.data.total} total messages` : 'Loading messages…'}
                </span>
            </div>

            {contactsQuery.isError ? (
                <div className="m-5 rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-sm text-rose-200">
                    Could not load contacts: {getApiErrorMessage(contactsQuery.error)}
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Contact</th>
                                <th>Subject</th>
                                <th>Message</th>
                                <th>Status</th>
                                <th className="text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {contactsQuery.isLoading ? (
                                Array.from({ length: 5 }, (_, index) => (
                                    <tr key={index}>
                                        {Array.from({ length: 5 }, (_, column) => (
                                            <td key={column}><div className="skeleton h-4 w-3/4" /></td>
                                        ))}
                                    </tr>
                                ))
                            ) : contactsQuery.data?.data.length ? (
                                contactsQuery.data.data.map((contact) => (
                                    <tr key={contact.id}>
                                        <td>
                                            <span className="block font-medium text-slate-200">{contact.name}</span>
                                            <span className="mt-1 block text-[11px] text-muted">{contact.email}</span>
                                        </td>
                                        <td>{contact.subject || '—'}</td>
                                        <td><span className="line-clamp-2">{contact.message}</span></td>
                                        <td>
                                            <span className={`status-pill ${contact.is_read ? '' : 'trend-down'}`}>
                                                {contact.is_read ? 'Read' : 'Unread'}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="flex justify-end gap-1">
                                                <button
                                                    className="icon-button"
                                                    aria-label={`View message from ${contact.name}`}
                                                    onClick={() => setSelectedId(contact.id)}
                                                >
                                                    <Eye size={15} />
                                                </button>
                                                <button
                                                    className="icon-button"
                                                    aria-label={`Edit contact from ${contact.name}`}
                                                    onClick={() => openEditor(contact)}
                                                >
                                                    <Pencil size={15} />
                                                </button>
                                                {!contact.is_read && (
                                                    <button
                                                        className="icon-button text-emerald-300"
                                                        aria-label={`Mark message from ${contact.name} as read`}
                                                        onClick={() => markReadMutation.mutate(contact.id)}
                                                    >
                                                        <Check size={15} />
                                                    </button>
                                                )}
                                                <button
                                                    className="icon-button text-rose-300 hover:bg-rose-400/10"
                                                    aria-label={`Delete message from ${contact.name}`}
                                                    onClick={() => {
                                                        if (window.confirm('Delete this contact message? This cannot be undone.')) {
                                                            deleteMutation.mutate(contact.id);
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
                                    <td className="py-12 text-center text-sm text-muted" colSpan={5}>No contact messages found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="flex items-center justify-between border-t border-white/10 px-5 py-4 sm:px-6">
                <p className="text-xs text-muted">
                    Page {contactsQuery.data?.current_page ?? page} of {contactsQuery.data?.last_page ?? 1}
                </p>
                <div className="flex gap-2">
                    <button className="button-secondary" disabled={!contactsQuery.data || page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
                        Previous
                    </button>
                    <button className="button-secondary" disabled={!contactsQuery.data || page >= contactsQuery.data.last_page} onClick={() => setPage((value) => value + 1)}>
                        Next
                    </button>
                </div>
            </div>

            {selectedId !== null && (
                <div className="modal-backdrop" onMouseDown={(event) => {
                    if (event.target === event.currentTarget) {
                        setSelectedId(null);
                    }
                }}>
                    <section className="modal-card max-h-[90vh] w-full max-w-xl overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="contact-detail-title">
                        {detailQuery.isLoading ? (
                            <div className="space-y-3"><div className="skeleton h-6 w-1/2" /><div className="skeleton h-24 w-full" /></div>
                        ) : detailQuery.isError ? (
                            <p className="form-error">Could not load this message: {getApiErrorMessage(detailQuery.error)}</p>
                        ) : detailQuery.data ? (
                            <>
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <h2 id="contact-detail-title" className="text-lg font-semibold text-white">{detailQuery.data.subject || 'Contact message'}</h2>
                                        <p className="mt-1 text-sm text-muted">{detailQuery.data.name} · {detailQuery.data.email}</p>
                                    </div>
                                    <span className={`status-pill ${detailQuery.data.is_read ? '' : 'trend-down'}`}>
                                        {detailQuery.data.is_read ? 'Read' : 'Unread'}
                                    </span>
                                </div>
                                <p className="mt-5 whitespace-pre-wrap rounded-xl border border-white/10 bg-black/10 p-4 text-sm leading-6 text-slate-200">
                                    {detailQuery.data.message}
                                </p>
                                <p className="mt-3 text-xs text-muted">
                                    {detailQuery.data.phone || 'No phone provided'} · {new Date(detailQuery.data.created_at).toLocaleString()}
                                </p>
                                <div className="mt-6 flex justify-end gap-3">
                                    {!detailQuery.data.is_read && (
                                        <button className="button-secondary" onClick={() => markReadMutation.mutate(detailQuery.data.id)}>
                                            <Check size={15} /> Mark read
                                        </button>
                                    )}
                                    <button className="button-secondary" onClick={() => setSelectedId(null)}>Close</button>
                                </div>
                            </>
                        ) : null}
                    </section>
                </div>
            )}

            {(creating || editing !== null) && (
                <div className="modal-backdrop" onMouseDown={(event) => {
                    if (event.target === event.currentTarget) {
                        setCreating(false);
                        setEditing(null);
                    }
                }}>
                    <section className="modal-card max-h-[90vh] w-full max-w-xl overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="contact-editor-title">
                        <h2 id="contact-editor-title" className="text-lg font-semibold text-white">
                            {editing ? 'Edit contact' : 'Create contact'}
                        </h2>
                        <form className="mt-5 space-y-4" onSubmit={submitContact}>
                            <label className="form-label">
                                <span>Name</span>
                                <input className="form-input" required value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} />
                            </label>
                            <label className="form-label">
                                <span>Email</span>
                                <input className="form-input" type="email" required value={draft.email} onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))} />
                            </label>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <label className="form-label">
                                    <span>Phone (optional)</span>
                                    <input className="form-input" value={draft.phone} onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value }))} />
                                </label>
                                <label className="form-label">
                                    <span>Subject (optional)</span>
                                    <input className="form-input" value={draft.subject} onChange={(event) => setDraft((current) => ({ ...current, subject: event.target.value }))} />
                                </label>
                            </div>
                            <label className="form-label">
                                <span>Message</span>
                                <textarea className="form-input min-h-28" required value={draft.message} onChange={(event) => setDraft((current) => ({ ...current, message: event.target.value }))} />
                            </label>
                            {editing && (
                                <label className="form-label">
                                    <span className="flex items-center gap-3">
                                        <input type="checkbox" checked={draft.is_read} onChange={(event) => setDraft((current) => ({ ...current, is_read: event.target.checked }))} />
                                        Mark as read
                                    </span>
                                </label>
                            )}
                            <div className="flex justify-end gap-3 pt-2">
                                <button className="button-secondary" type="button" onClick={() => { setCreating(false); setEditing(null); }}>Cancel</button>
                                <button className="button-primary" type="submit" disabled={saveMutation.isPending}>
                                    {saveMutation.isPending ? 'Saving…' : 'Save contact'}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}
        </section>
    );
}
