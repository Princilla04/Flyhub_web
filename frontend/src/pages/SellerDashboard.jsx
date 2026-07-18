import { useEffect, useState } from 'react'
import { addProduct, deleteProduct, geocodeLocation, getOrders, getProducts, getSellerAddresses, saveSellerAddress, setSellerDefaultAddress, updateOrderStatus, updateProduct } from '../api/flyhubApi.js'
import { ASSET_BASE_URL } from '../config/apiConfig.js'

function SellerDashboard({ seller, onLogout }) {
  const [form, setForm] = useState({ name: '', category: '', customCategory: '', description: '', additionalInformation: '', price: '', weight: '', weightUnit: '', images: [] })
  const [products, setProducts] = useState([])
  const [status, setStatus] = useState({ type: '', message: '' })
  const [saving, setSaving] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [orders, setOrders] = useState([])
  const [cancellingOrder, setCancellingOrder] = useState(null)
  const [cancellationReason, setCancellationReason] = useState('')
  const [addressManagerOpen, setAddressManagerOpen] = useState(false)

  const loadProducts = async () => {
    try {
      const data = await getProducts(seller.id)
      setProducts(data.products)
    } catch (error) {
      setStatus({ type: 'error', message: error.message })
    }
  }

  const loadOrders = async () => {
    try { const data = await getOrders({ sellerId: seller.id }); setOrders(data.orders) }
    catch (error) { setStatus({ type: 'error', message: error.message }) }
  }

  useEffect(() => { loadProducts(); loadOrders() }, [])

  const changeOrderStatus = async (orderId, orderStatus) => {
    try { const data = await updateOrderStatus(orderId, seller.id, orderStatus); setOrders((current) => current.map((order) => order._id === orderId ? data.order : order)) }
    catch (error) { setStatus({ type: 'error', message: error.message }) }
  }

  const cancelOrder = async (event) => {
    event.preventDefault()
    try {
      const data = await updateOrderStatus(cancellingOrder._id, seller.id, 'cancelled', cancellationReason)
      setOrders((current) => current.map((order) => order._id === cancellingOrder._id ? data.order : order))
      setCancellingOrder(null)
      setCancellationReason('')
    } catch (error) { setStatus({ type: 'error', message: error.message }) }
  }

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setStatus({ type: '', message: '' })
    try {
      const category = form.category === 'Other' ? form.customCategory.trim() : form.category
      const data = await addProduct({ sellerId: seller.id, ...form, category })
      setProducts((current) => [data.product, ...current])
      setForm({ name: '', category: '', customCategory: '', description: '', additionalInformation: '', price: '', weight: '', weightUnit: '', images: [] })
      setStatus({ type: 'success', message: data.message })
    } catch (error) {
      setStatus({ type: 'error', message: error.message })
    } finally {
      setSaving(false)
    }
  }

  const removeProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return
    try {
      const data = await deleteProduct(product._id, seller.id)
      setProducts((current) => current.filter((item) => item._id !== product._id))
      setStatus({ type: 'success', message: data.message })
    } catch (error) {
      setStatus({ type: 'error', message: error.message })
    }
  }

  const saveProductUpdate = async (updatedFields) => {
    const data = await updateProduct(editingProduct._id, { sellerId: seller.id, ...updatedFields })
    setProducts((current) => current.map((product) => product._id === data.product._id ? data.product : product))
    setStatus({ type: 'success', message: data.message })
    setEditingProduct(null)
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-emerald-900/10 bg-emerald-950 px-6 py-5 text-white sm:px-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div><span className="text-sm font-extrabold tracking-widest text-emerald-300">SELLER DASHBOARD</span><h1 className="m-0 mt-1 text-2xl font-extrabold">Welcome, {seller.name}</h1></div>
          <div className="flex gap-3"><button className="rounded-lg border border-white/20 px-4 py-2 text-sm font-bold hover:bg-white/10" type="button" onClick={() => setAddressManagerOpen(true)}>Pickup addresses</button><button className="rounded-lg border border-white/20 px-4 py-2 font-bold hover:bg-white/10" type="button" onClick={onLogout}>Logout</button></div>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-10 lg:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.2fr)] sm:px-10">
        <section className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-extrabold tracking-widest text-emerald-700 uppercase">Product catalogue</p>
          <h2 className="mt-2 mb-6 text-3xl font-extrabold">Add a product</h2>
          <form className="grid gap-4" onSubmit={submit}>
            <Field label="Product name"><input className={inputStyles} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Example: Survey drone" required /></Field>
            <Field label="Category"><select className={inputStyles} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value, customCategory: e.target.value === 'Other' ? form.customCategory : '' })} required><option value="" disabled>Select product category</option>{PRODUCT_CATEGORIES.map((category) => <option value={category} key={category}>{category}</option>)}</select></Field>
            {form.category === 'Other' && <Field label="Custom category"><input className={inputStyles} value={form.customCategory} onChange={(e) => setForm({ ...form, customCategory: e.target.value })} placeholder="Type your product category" required /></Field>}
            <Field label="Price (INR)"><input className={inputStyles} type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="0.00" required /></Field>
            <Field label="Product weight"><div className="grid grid-cols-[1fr_120px] gap-2"><input className={inputStyles} type="number" min="0.001" step="0.001" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} placeholder="Weight" required /><select className={inputStyles} value={form.weightUnit} onChange={(e) => setForm({ ...form, weightUnit: e.target.value })} required><option value="" disabled>Unit</option><option value="kg">kg</option><option value="g">gram</option><option value="mg">mg</option><option value="lb">lb</option><option value="oz">oz</option></select></div><small className="font-normal text-slate-500">Enter the packed weight and select its unit.</small></Field>
            <Field label="Description"><textarea className={`${inputStyles} resize-y`} rows="4" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe the product" required /></Field>
            <Field label="Additional information (optional)"><textarea className={`${inputStyles} resize-y`} rows="3" value={form.additionalInformation} onChange={(e) => setForm({ ...form, additionalInformation: e.target.value })} placeholder="Warranty, package contents, compatibility, handling notes, etc." /></Field>
            <Field label="Product images (up to 3)"><input className="w-full rounded-xl border border-slate-300 bg-white text-sm text-slate-600 file:mr-3 file:border-0 file:bg-emerald-50 file:px-3 file:py-3 file:font-bold file:text-emerald-800" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => setForm({ ...form, images: Array.from(event.target.files).slice(0, 3) })} required /><small className="font-normal text-slate-500">JPG, PNG, or WEBP. Maximum 5 MB each.</small></Field>
            {form.images.length > 0 && <div className="grid grid-cols-3 gap-2">{form.images.map((image, index) => <img className="aspect-square w-full rounded-lg object-cover" src={URL.createObjectURL(image)} alt={`Product preview ${index + 1}`} key={`${image.name}-${image.lastModified}`} />)}</div>}
            {status.message && <p className={`rounded-lg p-3 text-sm ${status.type === 'success' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{status.message}</p>}
            <button className="rounded-xl bg-emerald-800 px-5 py-3 font-extrabold text-white hover:bg-emerald-900 disabled:opacity-60" disabled={saving}>{saving ? 'Adding product...' : 'Add product'}</button>
          </form>
        </section>
        <section>
          <div className="mb-5 flex items-end justify-between"><div><p className="text-xs font-extrabold tracking-widest text-emerald-700 uppercase">Your inventory</p><h2 className="mt-1 text-3xl font-extrabold">Added products</h2></div><span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800">{products.length} products</span></div>
          <ProductGrid products={products} empty="Your products will appear here after you add them." onDelete={removeProduct} onEdit={setEditingProduct} />
        </section>
        <section className="lg:col-span-2"><div className="mb-5 flex items-end justify-between"><div><p className="text-xs font-extrabold tracking-widest text-emerald-700 uppercase">Customer orders</p><h2 className="mt-1 text-3xl font-extrabold">Orders to fulfil</h2></div><span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800">{orders.length} orders</span></div><div className="grid gap-4">{!orders.length && <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-10 text-center text-slate-500">Customer orders will appear here.</div>}{orders.map((order) => <article className="rounded-2xl border border-slate-200 bg-white p-5" key={order._id}><div className="flex flex-wrap items-start justify-between gap-3"><div><span className="text-xs text-slate-400">Order #{order._id.slice(-8).toUpperCase()}</span><h3 className="mt-1 font-extrabold">{order.items.filter((item) => String(item.sellerId) === seller.id).map((item) => `${item.name} × ${item.quantity}`).join(', ')}</h3><p className="mt-2 text-sm leading-6 text-slate-600">Deliver to: {order.recipientName}, {order.deliveryAddress} – {order.pincode}<br />Phone: {order.phone}</p>{order.cancellationReason && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"><b>Cancellation reason:</b> {order.cancellationReason}</p>}</div><select className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold capitalize" value={order.status} onChange={(event) => event.target.value === 'cancelled' ? setCancellingOrder(order) : changeOrderStatus(order._id, event.target.value)} disabled={order.status === 'delivered' || order.status === 'cancelled'}><option value="placed" disabled>Placed</option><option value="confirmed">Confirmed</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></div></article>)}</div></section>
      </div>
      {editingProduct && <EditProductModal product={editingProduct} onSave={saveProductUpdate} onClose={() => setEditingProduct(null)} />}
      {cancellingOrder && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm"><form className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl" onSubmit={cancelOrder}><span className="text-xs font-extrabold tracking-wider text-red-600 uppercase">Cancel order</span><h2 className="mt-2 text-2xl font-extrabold">Provide a reason</h2><p className="mt-2 text-sm leading-6 text-slate-500">The buyer will see this explanation in their order history.</p><textarea className="mt-5 min-h-28 w-full resize-y rounded-xl border border-slate-300 p-3.5 outline-none focus:border-red-500 focus:ring-3 focus:ring-red-500/10" value={cancellationReason} onChange={(event) => setCancellationReason(event.target.value)} placeholder="Example: Product is currently out of stock" minLength="5" required autoFocus/><div className="mt-5 grid grid-cols-2 gap-3"><button className="rounded-xl border border-slate-300 px-4 py-3 font-bold" type="button" onClick={() => { setCancellingOrder(null); setCancellationReason('') }}>Keep order</button><button className="rounded-xl bg-red-600 px-4 py-3 font-bold text-white hover:bg-red-700" type="submit">Cancel order</button></div></form></div>}
      {addressManagerOpen && <PickupAddressManager seller={seller} onClose={() => setAddressManagerOpen(false)} />}
    </main>
  )
}

const inputStyles = 'w-full rounded-xl border border-slate-300 px-3.5 py-3 outline-none focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/10'
function Field({ label, children }) { return <label className="grid gap-2 text-sm font-bold text-slate-700">{label}{children}</label> }
export function ProductGrid({ products, empty, onDelete, onEdit }) {
  if (!products.length) return <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-12 text-center text-slate-500">{empty}</div>
  const groupedProducts = products.reduce((groups, product) => {
    const category = product.category?.trim() || 'Other'
    if (!groups[category]) groups[category] = []
    groups[category].push(product)
    return groups
  }, {})

  return <div className="grid gap-8">{Object.entries(groupedProducts).map(([category, categoryProducts]) => <section key={category}><div className="mb-4 flex items-center gap-3"><h3 className="text-xl font-extrabold text-slate-950">{category}</h3><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">{categoryProducts.length}</span><div className="h-px flex-1 bg-slate-200" /></div><div className="grid items-start gap-5 sm:grid-cols-2">{categoryProducts.map((product) => <ProductCard product={product} onDelete={onDelete} onEdit={onEdit} key={product._id} />)}</div></section>)}</div>
}

function ProductCard({ product, onDelete, onEdit }) {
  const images = product.imageUrls || []
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {images.length > 0 && (
        <div className="bg-slate-100 p-2">
          <img className="aspect-[16/10] w-full rounded-xl object-cover" src={`${ASSET_BASE_URL}${images[0]}`} alt={product.name} />
          {images.length > 1 && <div className={`mt-2 grid h-20 gap-2 ${images.length === 2 ? 'grid-cols-1' : 'grid-cols-2'}`}>{images.slice(1).map((url, index) => <img className="h-20 w-full rounded-lg object-cover" src={`${ASSET_BASE_URL}${url}`} alt={`${product.name} view ${index + 2}`} key={url} />)}</div>}
        </div>
      )}
      <div className="p-5">
        <span className="text-xs font-extrabold text-emerald-700 uppercase">{product.category}</span>
        <h3 className="mt-2 mb-3 break-words text-xl font-extrabold text-slate-950">{product.name}</h3>
        <p className="line-clamp-5 text-sm leading-6 break-words text-slate-600">{product.description}</p>{product.weight && <p className="mt-3 text-sm font-bold text-slate-500">Weight: {product.weight} {product.weightUnit}</p>}
        <div className="mt-5 flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
          <strong className="shrink-0 text-xl text-emerald-900">₹{Number(product.price).toLocaleString('en-IN')}</strong>
          <small className="truncate text-right text-slate-500">{product.sellerName}</small>
        </div>
        {(onEdit || onDelete) && <div className="mt-4 grid grid-cols-2 gap-2">{onEdit && <button className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 font-extrabold text-emerald-800 transition hover:bg-emerald-100" type="button" onClick={() => onEdit(product)}>Update product</button>}{onDelete && <button className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 font-extrabold text-red-700 transition hover:bg-red-100" type="button" onClick={() => onDelete(product)}>Delete product</button>}</div>}
      </div>
    </article>
  )
}

const PRODUCT_CATEGORIES = [
  'Complete Drones',
  'Drone Accessories',
  'Spare Parts',
  'Batteries & Chargers',
  'Cameras & Payloads',
  'Controllers & Communication',
  'Software & Equipment',
  'Other',
]

function EditProductModal({ product, onSave, onClose }) {
  const isKnownCategory = PRODUCT_CATEGORIES.includes(product.category) && product.category !== 'Other'
  const [form, setForm] = useState({ name: product.name, category: isKnownCategory ? product.category : 'Other', customCategory: isKnownCategory ? '' : product.category, description: product.description, additionalInformation: product.additionalInformation || '', price: product.price, weight: product.weight || '', weightUnit: product.weightUnit || '', images: [] })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await onSave({ name: form.name, category: form.category === 'Other' ? form.customCategory.trim() : form.category, description: form.description, additionalInformation: form.additionalInformation, price: form.price, weight: form.weight, weightUnit: form.weightUnit, images: form.images })
    } catch (requestError) {
      setError(requestError.message)
      setSaving(false)
    }
  }

  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/65 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Update product" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"><div className="mb-6 flex items-center justify-between"><div><span className="text-xs font-extrabold tracking-widest text-emerald-700 uppercase">Seller inventory</span><h2 className="mt-1 text-3xl font-black">Update product</h2></div><button className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-xl" type="button" onClick={onClose} aria-label="Close update form">×</button></div><form className="grid gap-4" onSubmit={submit}><Field label="Product name"><input className={inputStyles} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></Field><Field label="Category"><select className={inputStyles} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required>{PRODUCT_CATEGORIES.map((category) => <option value={category} key={category}>{category}</option>)}</select></Field>{form.category === 'Other' && <Field label="Custom category"><input className={inputStyles} value={form.customCategory} onChange={(event) => setForm({ ...form, customCategory: event.target.value })} required /></Field>}<Field label="Price (INR)"><input className={inputStyles} type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required /></Field><Field label="Product weight"><div className="grid grid-cols-[1fr_120px] gap-2"><input className={inputStyles} type="number" min="0.001" step="0.001" value={form.weight} onChange={(event) => setForm({ ...form, weight: event.target.value })} placeholder="Weight" required /><select className={inputStyles} value={form.weightUnit} onChange={(event) => setForm({ ...form, weightUnit: event.target.value })} required><option value="" disabled>Unit</option><option value="kg">kg</option><option value="g">gram</option><option value="mg">mg</option><option value="lb">lb</option><option value="oz">oz</option></select></div></Field><Field label="Description"><textarea className={`${inputStyles} resize-y`} rows="5" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></Field><Field label="Additional information (optional)"><textarea className={`${inputStyles} resize-y`} rows="3" value={form.additionalInformation} onChange={(event) => setForm({ ...form, additionalInformation: event.target.value })} placeholder="Warranty, package contents, compatibility, handling notes, etc." /></Field><PhotoPicker currentUrls={product.imageUrls} images={form.images} onChange={(images) => setForm({ ...form, images })} />{error && <p className="rounded-xl bg-red-100 p-3 text-sm text-red-800">{error}</p>}<button className="rounded-xl bg-emerald-800 px-5 py-3.5 font-extrabold text-white hover:bg-emerald-900 disabled:opacity-60" disabled={saving}>{saving ? 'Saving changes...' : 'Save changes'}</button></form></section></div>
}

function PhotoPicker({ currentUrls, images, onChange }) {
  const previews = images.length
    ? images.map((image) => URL.createObjectURL(image))
    : currentUrls.map((url) => `${ASSET_BASE_URL}${url}`)

  return <div className="grid gap-2"><div className="flex items-center justify-between"><span className="text-sm font-bold text-slate-700">Product photos</span><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800">{images.length ? images.length : currentUrls.length} / 3 photos</span></div><div className="grid grid-cols-3 gap-2">{[0, 1, 2].map((index) => previews[index] ? <div className="relative overflow-hidden rounded-xl border border-slate-200" key={index}><img className="aspect-square w-full object-cover" src={previews[index]} alt={`Product ${index + 1}`} /><span className="absolute right-1.5 bottom-1.5 rounded-md bg-slate-950/70 px-1.5 py-0.5 text-[10px] font-bold text-white">{index + 1}</span></div> : <div className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 text-center text-xs font-bold text-slate-400" key={index}><span><b className="block text-xl text-emerald-600">+</b>Photo {index + 1}</span></div>)}</div><label className="mt-1 flex cursor-pointer items-center justify-center rounded-xl border border-emerald-700 bg-emerald-50 px-4 py-3 text-sm font-extrabold text-emerald-800 transition hover:bg-emerald-100"><input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => onChange(Array.from(event.target.files).slice(0, 3))} />Select up to 3 new photos</label><small className="font-normal leading-5 text-slate-500">Hold Ctrl while selecting to choose multiple photos. New selections replace the current photo set; leave unchanged to keep existing photos.</small></div>
}

function PickupAddressManager({ seller, onClose }) {
  const [addresses, setAddresses] = useState([])
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ label: 'Warehouse', addressLine: '', city: '', state: '', pincode: '', latitude: '', longitude: '', isDefault: false })
  const [message, setMessage] = useState('')
  useEffect(() => { getSellerAddresses(seller.id).then((data) => setAddresses(data.addresses)).catch((error) => setMessage(error.message)) }, [seller.id])
  const update = ({ target }) => setForm((current) => ({ ...current, [target.name]: target.type === 'checkbox' ? target.checked : target.value, ...(['addressLine', 'city', 'state', 'pincode'].includes(target.name) ? { latitude: '', longitude: '' } : {}) }))
  const addAddress = async (event) => {
    event.preventDefault()
    try { const coordinates = form.latitude !== '' && form.longitude !== '' ? form : await geocodeLocation(`${form.addressLine}, ${form.city}, ${form.state}, ${form.pincode}, India`); const data = await saveSellerAddress(seller.id, { ...form, latitude: coordinates.latitude, longitude: coordinates.longitude }); setAddresses(data.addresses); setForm({ label: 'Warehouse', addressLine: '', city: '', state: '', pincode: '', latitude: '', longitude: '', isDefault: false }); setAdding(false); setMessage(data.message) }
    catch (error) { setMessage(error.message) }
  }
  const makeDefault = async (addressId) => {
    try { const data = await setSellerDefaultAddress(seller.id, addressId); setAddresses(data.addresses); setMessage(data.message) }
    catch (error) { setMessage(error.message) }
  }
  return <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><aside className="ml-auto h-full w-full max-w-lg overflow-y-auto bg-slate-50 p-6 shadow-2xl"><div className="flex items-center justify-between"><div><span className="text-xs font-extrabold text-emerald-700 uppercase">Seller locations</span><h2 className="mt-1 text-3xl font-extrabold">Pickup addresses</h2></div><button className="grid h-10 w-10 place-items-center rounded-full bg-white text-xl" onClick={onClose}>×</button></div><p className="mt-2 text-sm text-slate-500">Manage warehouses, stores, and the default pickup location.</p><div className="mt-6 grid gap-3">{addresses.map((address) => <article className={`rounded-2xl border bg-white p-5 ${address.isDefault ? 'border-emerald-500 ring-2 ring-emerald-500/10' : 'border-slate-200'}`} key={address._id}><div className="flex justify-between gap-3"><div><b>{address.label}</b>{address.isDefault && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-800">DEFAULT</span>}<p className="mt-2 text-sm leading-6 text-slate-600">{address.addressLine}{address.city && `, ${address.city}`}{address.state && `, ${address.state}`} – {address.pincode}</p></div>{!address.isDefault && address._id !== 'legacy' && <button className="h-fit text-xs font-bold text-emerald-700" onClick={() => makeDefault(address._id)}>Make default</button>}</div></article>)}</div>{message && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}{adding ? <form className="mt-5 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5" onSubmit={addAddress}><h3 className="font-extrabold">Add pickup address</h3><input className={inputStyles} name="label" value={form.label} onChange={update} placeholder="Label, e.g. Main warehouse" required/><textarea className={inputStyles} name="addressLine" value={form.addressLine} onChange={update} placeholder="Building, street and area" required/><div className="grid grid-cols-2 gap-3"><input className={inputStyles} name="city" value={form.city} onChange={update} placeholder="City" required/><input className={inputStyles} name="state" value={form.state} onChange={update} placeholder="State" required/></div><input className={inputStyles} name="pincode" value={form.pincode} onChange={update} placeholder="6-digit PIN code" maxLength="6" inputMode="numeric" required/><label className="flex gap-2 text-sm text-slate-600"><input type="checkbox" name="isDefault" checked={form.isDefault} onChange={update}/>Set as default pickup address</label><div className="grid grid-cols-2 gap-3"><button className="rounded-xl border p-3 font-bold" type="button" onClick={() => setAdding(false)}>Cancel</button><button className="rounded-xl bg-emerald-800 p-3 font-bold text-white">Save address</button></div></form> : <button className="mt-5 w-full rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50 p-4 font-extrabold text-emerald-800" onClick={() => setAdding(true)}>+ Add pickup address</button>}</aside></div>
}
export default SellerDashboard
