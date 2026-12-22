import CrudDataTable from '../components/CrudDataTable';

interface CategoryRecord {
    id: number;
    name: string;
    slug: string;
    description: string | null;
}

export default function CategoriesPage() {
    return (
        <CrudDataTable<CategoryRecord>
            title="Categories"
            singularTitle="Category"
            description="Create, update, and remove content categories."
            endpoint="/admin/categories"
            columns={[
                { key: 'name', label: 'Name' },
                { key: 'slug', label: 'Slug' },
                { key: 'description', label: 'Description' },
            ]}
            fields={[
                { key: 'name', label: 'Name' },
                { key: 'description', label: 'Description', multiline: true },
            ]}
            filters={[
                {
                    key: 'description',
                    label: 'Description',
                    options: [
                        { value: '', label: 'All categories' },
                        { value: 'present', label: 'With description' },
                        { value: 'missing', label: 'Without description' },
                    ],
                },
            ]}
        />
    );
}
