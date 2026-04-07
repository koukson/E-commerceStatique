import { useState, useEffect } from 'react';
import ProductCard from '../components/ProductCard';
import { Product } from '../types';
import { Search, Filter } from 'lucide-react';
import { store } from '../data/staticStore';

const Products = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>(['Tous']);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tous');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCategories(['Tous', ...store.getCategories()]);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      try {
        setError(null);
        const allProducts = store.getProducts();
        const normalizedSearch = searchTerm.trim().toLowerCase();
        const filtered = allProducts.filter((product) => {
          const matchesCategory =
            selectedCategory === 'Tous' || product.category === selectedCategory;
          const matchesSearch =
            normalizedSearch.length === 0 ||
            product.name.toLowerCase().includes(normalizedSearch) ||
            product.description.toLowerCase().includes(normalizedSearch);
          return matchesCategory && matchesSearch;
        });
        setProducts(filtered);
      } catch (err) {
        console.error('Erreur lors du filtrage des produits:', err);
        setError('Erreur lors du chargement des produits');
      }
    }, 300); // Debounce de 300ms pour la recherche

    return () => clearTimeout(timeoutId);
  }, [searchTerm, selectedCategory]);

  return (
    <div className="min-h-screen py-8">
      <div className="container mx-auto px-4">
        <h1 className="text-4xl font-bold mb-8">Nos Produits</h1>

        {/* Search and Filter */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="form-control flex-1">
            <div className="input-group">
              <span>
                <Search className="w-5 h-5" />
              </span>
              <input
                type="text"
                placeholder="Rechercher un produit..."
                className="input input-bordered w-full"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="form-control">
            <div className="input-group">
              <span>
                <Filter className="w-5 h-5" />
              </span>
              <select
                className="select select-bordered"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="text-center py-12">
            <span className="loading loading-spinner loading-lg"></span>
            <p className="mt-4 text-base-content/70">Chargement des produits...</p>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <div className="alert alert-error">
              <span>{error}</span>
            </div>
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-xl text-base-content/70">
              Aucun produit trouvé pour votre recherche.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Products;
