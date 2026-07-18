import { useEffect, useMemo, useState } from 'react'
import { createOrder, geocodeLocation, getBuyerAddresses, getOrders, getProducts } from '../api/flyhubApi.js'
import { ASSET_BASE_URL } from '../config/apiConfig.js'

function BuyerMarketplace({ buyer, onLogout }) {
  const [products, setProducts] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [cart, setCart] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [ordersOpen, setOrdersOpen] = useState(false)

  const addToCart = (product) => {
    setCart((current) => current.some((item) => item._id === product._id)
      ? current.map((item) => item._id === product._id ? { ...item, quantity: Math.min(99, item.quantity + 1) } : item)
      : [...current, { ...product, quantity: 1 }])
    setSelectedProduct(null)
    setCartOpen(true)
  }

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    getProducts().then((data) => setProducts(data.products)).catch((requestError) => setError(requestError.message)).finally(() => setLoading(false))
  }, [])

  const categories = useMemo(() => ['All', ...new Set(products.map((product) => product.category).filter(Boolean))], [products])
  const visibleProducts = useMemo(() => {
    const search = query.trim().toLowerCase()
    return products.filter((product) => (selectedCategory === 'All' || product.category === selectedCategory) && (!search || `${product.name} ${product.description} ${product.sellerName} ${product.category}`.toLowerCase().includes(search)))
  }, [products, query, selectedCategory])

  return (
    <main className="min-h-screen bg-[#f4f7f5] font-sans text-slate-950">
      <header className="relative z-30 border-b border-white/10 bg-emerald-950 px-5 py-4 text-white sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5">
          <Brand />
          <div className="flex items-center gap-3"><div className="hidden border-r border-white/15 pr-4 text-right sm:block"><span className="block text-[10px] tracking-wider text-emerald-200/55 uppercase">Signed in as</span><strong className="text-sm">{buyer.name}</strong></div><button className="hidden rounded-xl border border-white/20 px-3 py-2.5 text-xs font-bold sm:block" type="button" onClick={() => setOrdersOpen(true)}>My Orders</button><button className="relative grid h-11 w-11 place-items-center rounded-xl bg-emerald-400 text-emerald-950 transition hover:-translate-y-0.5 hover:bg-emerald-300" type="button" onClick={() => setCartOpen(true)} aria-label={`Open cart with ${cartCount} items`} title="Shopping cart"><svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1"/><circle cx="19" cy="20" r="1"/><path d="M3 4h2l2.4 10.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 7H6"/></svg>{cartCount > 0 && <span className="absolute -top-2 -right-2 grid min-h-5 min-w-5 place-items-center rounded-full border-2 border-emerald-950 bg-white px-1 text-[10px] font-black text-emerald-950">{cartCount > 99 ? '99+' : cartCount}</span>}</button><button className="rounded-xl border border-white/20 px-4 py-2 text-xs font-bold tracking-wider uppercase transition hover:bg-white/10" type="button" onClick={onLogout}>Sign out</button></div>
        </div>
      </header>

      <section className="relative min-h-[520px] overflow-hidden bg-[radial-gradient(circle_at_82%_18%,#176348_0,transparent_34%),linear-gradient(145deg,#071c15,#0c3326)] px-5 pt-20 pb-40 text-white sm:px-8 sm:pt-24">
        <div className="pointer-events-none absolute -right-36 -bottom-72 h-[620px] w-[620px] rounded-full border-[80px] border-emerald-300/8" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1fr_340px]">
          <div>
            <span className="text-xs font-extrabold tracking-[0.18em] text-emerald-300 uppercase">India's drone ecosystem</span>
            <h1 className="mt-5 max-w-4xl text-5xl leading-[1.02] font-extrabold tracking-[-0.055em] sm:text-7xl">Find the right equipment for every mission.</h1>
            <p className="mt-7 max-w-2xl text-base leading-8 text-emerald-100/70 sm:text-lg">Explore professional drones, payloads and flight essentials from verified sellers across India.</p>
          </div>
          <aside className="hidden rounded-3xl border border-white/15 bg-white/[0.07] p-6 shadow-2xl shadow-black/10 backdrop-blur lg:block">
            <div className="mb-6 flex items-center justify-between"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-400 text-xl font-black text-emerald-950">✓</span><span className="rounded-full border border-emerald-300/25 px-3 py-1 text-[10px] font-extrabold tracking-wider text-emerald-200 uppercase">Trusted network</span></div>
            <h2 className="text-xl font-extrabold">Built for confident buying</h2>
            <p className="mt-2 text-sm leading-6 text-emerald-100/60">Every listing connects you directly with a verified marketplace seller.</p>
            <div className="mt-6 grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-5 text-center">
              <div><strong className="block text-lg">100%</strong><span className="text-[9px] tracking-wider text-emerald-200/50 uppercase">Verified</span></div>
              <div><strong className="block text-lg">Pan India</strong><span className="text-[9px] tracking-wider text-emerald-200/50 uppercase">Reach</span></div>
              <div><strong className="block text-lg">Direct</strong><span className="text-[9px] tracking-wider text-emerald-200/50 uppercase">Sellers</span></div>
            </div>
          </aside>
        </div>
      </section>

      <section className="relative z-10 -mt-20 bg-[#f4f7f5] pb-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_24px_70px_rgba(7,26,20,.12)] sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <label className="relative flex-1"><span className="sr-only">Search products</span><svg className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input className="w-full rounded-xl border border-slate-200 bg-slate-50 py-4 pr-4 pl-12 outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-3 focus:ring-emerald-600/10" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search drones, accessories, sellers..." /></label>
            <div className="flex gap-2 overflow-x-auto pb-1 lg:max-w-[58%]">{categories.map((category) => <button className={`shrink-0 rounded-xl px-5 py-3.5 text-xs font-bold tracking-wider uppercase transition ${selectedCategory === category ? 'bg-emerald-800 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-800'}`} type="button" onClick={() => setSelectedCategory(category)} key={category}>{category}</button>)}</div>
          </div>
        </div>

        <div className="mt-16 mb-8 flex items-end justify-between gap-4">
          <div><span className="text-xs font-extrabold tracking-[0.16em] text-emerald-700 uppercase">Marketplace catalogue</span><h2 className="mt-2 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">{selectedCategory === 'All' ? 'Explore products' : selectedCategory}</h2><p className="mt-3 max-w-xl text-sm leading-6 text-slate-500">Curated equipment from trusted sellers, ready for your next operation.</p></div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-bold text-emerald-800">{visibleProducts.length} {visibleProducts.length === 1 ? 'product' : 'products'}</span>
        </div>

        {loading && <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((item) => <div className="h-96 animate-pulse bg-[#deddd6]" key={item} />)}</div>}
        {error && <div className="border border-red-200 bg-red-50 p-6 text-red-800"><strong>Unable to load products.</strong><p className="mt-1 text-sm">{error}</p></div>}
        {!loading && !error && visibleProducts.length === 0 && <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white px-6 py-20 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-2xl text-emerald-700">⌕</div><h3 className="mt-5 text-xl font-extrabold">No products found</h3><p className="mt-2 text-slate-500">Try a different search term or category.</p></div>}
        {!loading && !error && visibleProducts.length > 0 && <div className="grid items-start gap-7 sm:grid-cols-2 lg:grid-cols-3">{visibleProducts.map((product) => <BuyerProductCard product={product} onView={() => setSelectedProduct(product)} onAdd={() => addToCart(product)} key={product._id} />)}</div>}
        </div>
      </section>
      {selectedProduct && <ProductDetails product={selectedProduct} onAdd={() => addToCart(selectedProduct)} onClose={() => setSelectedProduct(null)} />}
      {cartOpen && <CartDrawer buyer={buyer} cart={cart} setCart={setCart} onClose={() => setCartOpen(false)} />}
      {ordersOpen && <BuyerOrders buyer={buyer} onClose={() => setOrdersOpen(false)} />}
    </main>
  )
}

function Brand() {
  return <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-400 font-black text-emerald-950">D</div><div><strong className="block text-lg leading-none">Drone Marketplace</strong><span className="text-xs text-emerald-200/65">India's drone ecosystem</span></div></div>
}

function BuyerProductCard({ product, onView, onAdd }) {
  const images = product.imageUrls || []
  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(7,26,20,.12)]">
      <div className="relative overflow-hidden bg-slate-100">
        {images[0] ? <img className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-[1.04]" src={`${ASSET_BASE_URL}${images[0]}`} alt={product.name} /> : <div className="grid aspect-[4/3] place-items-center text-slate-400">No image</div>}
        <span className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-extrabold tracking-wide text-emerald-800 uppercase backdrop-blur">{product.category}</span>
        {images.length > 1 && <span className="absolute right-3 bottom-3 bg-[#071a14]/75 px-2.5 py-1 text-xs text-white backdrop-blur">+{images.length - 1} photos</span>}
      </div>
      <div className="p-6">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold text-emerald-700"><span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-100">✓</span><span className="truncate">Verified seller · {product.sellerName}</span></div>
        <h3 className="line-clamp-2 text-xl font-extrabold tracking-tight">{product.name}</h3>
        <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-slate-600">{product.description}</p>{product.weight && <p className="mt-2 text-xs font-bold text-slate-500">Packed weight: {product.weight} {product.weightUnit}</p>}
        <div className="mt-5 border-t border-slate-100 pt-4"><div className="mb-4"><span className="block text-[9px] font-bold tracking-wider text-slate-400 uppercase">Listed price</span><strong className="text-2xl font-black text-emerald-900">₹{Number(product.price).toLocaleString('en-IN')}</strong></div><div className="grid grid-cols-2 gap-2"><button className="rounded-xl border border-emerald-700 px-3 py-2.5 text-xs font-extrabold text-emerald-800 hover:bg-emerald-50" type="button" onClick={onView}>View product</button><button className="rounded-xl bg-emerald-800 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-900" type="button" onClick={onAdd}>Add to cart</button></div></div>
      </div>
    </article>
  )
}

function ProductDetails({ product, onAdd, onClose }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#03100c]/80 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-label={`${product.name} details`} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <article className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 p-6"><div><span className="text-xs font-extrabold tracking-wider text-emerald-700 uppercase">{product.category}</span><h2 className="mt-1 text-3xl font-extrabold">{product.name}</h2></div><button className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-xl text-slate-600 hover:bg-slate-200" type="button" onClick={onClose} aria-label="Close product details">×</button></div>
        <div className="grid gap-8 p-6 md:grid-cols-2 md:p-8">
          <div className="grid gap-3">{product.imageUrls?.map((url, index) => <img className="w-full object-cover" src={`${ASSET_BASE_URL}${url}`} alt={`${product.name} ${index + 1}`} key={url} />)}</div>
          <div><span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-800">✓ Verified seller</span><h3 className="mt-7 text-xs font-bold tracking-wider text-slate-400 uppercase">Sold by</h3><p className="mt-1 text-xl font-extrabold">{product.sellerName}</p><h3 className="mt-7 text-xs font-bold tracking-wider text-slate-400 uppercase">Product description</h3><p className="mt-2 leading-7 text-slate-600">{product.description}</p>{product.additionalInformation && <><h3 className="mt-6 text-xs font-bold tracking-wider text-slate-400 uppercase">Additional information</h3><p className="mt-2 whitespace-pre-line leading-7 text-slate-600">{product.additionalInformation}</p></>}{product.weight && <div className="mt-5 rounded-xl bg-slate-100 p-4"><span className="text-xs font-bold text-slate-400 uppercase">Packed weight</span><strong className="mt-1 block">{product.weight} {product.weightUnit}</strong></div>}<div className="mt-8 rounded-2xl bg-emerald-950 p-6 text-white"><span className="text-xs font-bold text-emerald-200 uppercase">Listed price</span><strong className="mt-1 block text-4xl font-black">₹{Number(product.price).toLocaleString('en-IN')}</strong><button className="mt-5 w-full rounded-xl bg-emerald-400 px-5 py-3.5 font-extrabold text-emerald-950 hover:bg-emerald-300" type="button" onClick={onAdd}>Add to cart</button></div></div>
        </div>
      </article>
    </div>
  )
}

function CartDrawer({ buyer, cart, setCart, onClose }) {
  const [step, setStep] = useState('cart')
  const [delivery, setDelivery] = useState({ recipientName: buyer.name || '', phone: '', address: '', city: '', state: '', pincode: '', latitude: '', longitude: '', instructions: '' })
  const [status, setStatus] = useState('')
  const [placing, setPlacing] = useState(false)
  const [order, setOrder] = useState(null)
  const [savedAddresses, setSavedAddresses] = useState([])
  const [selectedAddressId, setSelectedAddressId] = useState('new')
  const [saveAddress, setSaveAddress] = useState(true)
  useEffect(() => { getBuyerAddresses(buyer.id).then((data) => { setSavedAddresses(data.addresses); const preferred = data.addresses.find((address) => address.isDefault) || data.addresses[0]; if (preferred) { setSelectedAddressId(preferred._id); setDelivery((current) => ({ ...current, recipientName: preferred.recipientName, phone: preferred.phone, address: preferred.addressLine, city: preferred.city, state: preferred.state, pincode: preferred.pincode, latitude: preferred.latitude ?? '', longitude: preferred.longitude ?? '' })) } }).catch(() => {}) }, [buyer.id])
  const selectAddress = (id) => { setSelectedAddressId(id); if (id === 'new') { setDelivery({ recipientName: buyer.name || '', phone: '', address: '', city: '', state: '', pincode: '', latitude: '', longitude: '', instructions: '' }); return } const address = savedAddresses.find((item) => item._id === id); if (address) setDelivery((current) => ({ ...current, recipientName: address.recipientName, phone: address.phone, address: address.addressLine, city: address.city, state: address.state, pincode: address.pincode, latitude: address.latitude ?? '', longitude: address.longitude ?? '' })) }
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const update = ({ target }) => setDelivery((current) => ({ ...current, [target.name]: target.value, ...(['address', 'city', 'state', 'pincode'].includes(target.name) ? { latitude: '', longitude: '' } : {}) }))
  const placeOrder = async () => {
    setPlacing(true); setStatus('')
    try {
      const coordinates = delivery.latitude !== '' && delivery.longitude !== '' ? delivery : await geocodeLocation(`${delivery.address}, ${delivery.city}, ${delivery.state}, ${delivery.pincode}, India`)
      const data = await createOrder({ buyerId: buyer.id, ...delivery, latitude: coordinates.latitude, longitude: coordinates.longitude, deliveryAddress: `${delivery.address}, ${delivery.city}, ${delivery.state}`, deliveryInstructions: delivery.instructions, paymentMethod: 'cod', saveAddress, addressLine: delivery.address, city: delivery.city, state: delivery.state, items: cart.map((item) => ({ productId: item._id, quantity: item.quantity })) })
      setOrder(data.order); setCart([]); setStep('confirmation')
    } catch (error) { setStatus(error.message) } finally { setPlacing(false) }
  }
  const completeDelivery = delivery.recipientName && /^[6-9][0-9]{9}$/.test(delivery.phone) && delivery.address && delivery.city && delivery.state && /^[1-9][0-9]{5}$/.test(delivery.pincode)

  return <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><aside className="ml-auto flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
    <div className="border-b border-slate-200 p-6"><div className="flex items-center justify-between"><div><span className="text-xs font-extrabold tracking-wider text-emerald-700 uppercase">Secure checkout</span><h2 className="mt-1 text-3xl font-extrabold">{step === 'confirmation' ? 'Order confirmed' : 'Your order'}</h2></div><button className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-xl" onClick={onClose}>×</button></div>{step !== 'confirmation' && <div className="mt-5 grid grid-cols-3 gap-2">{[['cart','1. Cart'],['delivery','2. Delivery'],['review','3. Review']].map(([value,label]) => <div className={`rounded-lg p-2 text-center text-xs font-bold ${step === value ? 'bg-emerald-800 text-white' : 'bg-slate-100 text-slate-400'}`} key={value}>{label}</div>)}</div>}</div>
    <div className="flex-1 overflow-y-auto p-6">
      {step === 'cart' && <>{!cart.length && <p className="rounded-2xl border-2 border-dashed border-slate-200 p-10 text-center text-slate-500">Your cart is empty.</p>}{cart.map((item) => <div className="flex gap-4 border-b border-slate-100 py-4" key={item._id}>{item.imageUrls?.[0] && <img className="h-20 w-20 rounded-xl object-cover" src={`${ASSET_BASE_URL}${item.imageUrls[0]}`} alt="" />}<div className="flex-1"><b>{item.name}</b><p className="text-sm font-bold text-emerald-800">₹{item.price.toLocaleString('en-IN')}</p><div className="mt-2 flex gap-2"><button className="h-8 w-8 rounded-lg border" onClick={() => setCart((items) => items.map((x) => x._id === item._id ? {...x,quantity:Math.max(1,x.quantity-1)} : x))}>−</button><span className="p-1">{item.quantity}</span><button className="h-8 w-8 rounded-lg border" onClick={() => setCart((items) => items.map((x) => x._id === item._id ? {...x,quantity:x.quantity+1} : x))}>+</button><button className="ml-auto text-xs font-bold text-red-600" onClick={() => setCart((items) => items.filter((x) => x._id !== item._id))}>Remove</button></div></div></div>)}</>}
      {step === 'delivery' && <div className="grid gap-4">{savedAddresses.length > 0 && <div className="grid gap-3"><span className="text-sm font-bold text-slate-700">Saved addresses</span>{savedAddresses.map((address) => <label className={`cursor-pointer rounded-xl border p-4 ${selectedAddressId === address._id ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200'}`} key={address._id}><input className="mr-2 accent-emerald-700" type="radio" name="savedAddress" checked={selectedAddressId === address._id} onChange={() => selectAddress(address._id)}/><b>{address.label}{address.isDefault ? ' · Default' : ''}</b><p className="mt-1 pl-6 text-sm text-slate-600">{address.recipientName}, {address.addressLine}, {address.city} – {address.pincode}</p></label>)}<button className="rounded-xl border-2 border-dashed border-emerald-300 p-3 text-sm font-bold text-emerald-700" type="button" onClick={() => selectAddress('new')}>+ Add a new delivery address</button></div>}<CheckoutField label="Full name"><input className={checkoutInput} name="recipientName" value={delivery.recipientName} onChange={update}/></CheckoutField><CheckoutField label="Mobile number"><input className={checkoutInput} name="phone" value={delivery.phone} onChange={update} maxLength="10" inputMode="numeric"/></CheckoutField><CheckoutField label="House / building and street"><textarea className={checkoutInput} name="address" value={delivery.address} onChange={update}/></CheckoutField><div className="grid grid-cols-2 gap-3"><CheckoutField label="City"><input className={checkoutInput} name="city" value={delivery.city} onChange={update}/></CheckoutField><CheckoutField label="State"><input className={checkoutInput} name="state" value={delivery.state} onChange={update}/></CheckoutField></div><CheckoutField label="PIN code"><input className={checkoutInput} name="pincode" value={delivery.pincode} onChange={update} maxLength="6" inputMode="numeric"/></CheckoutField><CheckoutField label="Instructions (optional)"><textarea className={checkoutInput} name="instructions" value={delivery.instructions} onChange={update}/></CheckoutField>{selectedAddressId === 'new' && <label className="flex items-center gap-2 text-sm text-slate-600"><input className="accent-emerald-700" type="checkbox" checked={saveAddress} onChange={(event) => setSaveAddress(event.target.checked)}/>Save this address for future orders</label>}</div>}
      {step === 'review' && <div className="grid gap-5"><Review title="Delivery address"><p>{delivery.recipientName} · {delivery.phone}<br/>{delivery.address}, {delivery.city}, {delivery.state} – {delivery.pincode}</p><div className="mt-2 flex flex-wrap gap-3"><button className="rounded-lg border border-emerald-200 px-3 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-50" type="button" onClick={() => setStep('delivery')}>Change address</button><button className="rounded-lg bg-emerald-800 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-900" type="button" onClick={() => { selectAddress('new'); setStep('delivery') }}>+ Add new address</button></div></Review><Review title="Payment method"><label className="flex gap-3 rounded-xl bg-emerald-50 p-4 font-bold text-emerald-900"><input type="radio" checked readOnly/>Cash on Delivery</label><small className="text-slate-500">Online payments require a connected payment gateway.</small></Review><Review title="Order summary">{cart.map((item) => <p className="flex justify-between" key={item._id}><span>{item.name} × {item.quantity}</span><b>₹{(item.price*item.quantity).toLocaleString('en-IN')}</b></p>)}</Review>{status && <p className="rounded-xl bg-red-50 p-4 text-red-700">{status}</p>}</div>}
      {step === 'confirmation' && <div className="py-10 text-center"><div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-100 text-4xl text-emerald-700">✓</div><h3 className="mt-6 text-3xl font-extrabold">Order placed</h3><p className="mt-3 text-slate-500">Order ID: #{order?._id?.slice(-8).toUpperCase()}</p><p className="mt-2 text-sm text-slate-500">Cash on Delivery · Placed</p><button className="mt-8 rounded-xl bg-emerald-800 px-6 py-3 font-bold text-white" onClick={onClose}>Continue shopping</button></div>}
    </div>
    {step !== 'confirmation' && cart.length > 0 && <div className="border-t bg-slate-50 p-6"><div className="mb-4 flex justify-between"><b>Total</b><strong className="text-2xl text-emerald-900">₹{total.toLocaleString('en-IN')}</strong></div><div className="grid grid-cols-2 gap-3">{step !== 'cart' && <button className="rounded-xl border border-emerald-700 p-3 font-bold text-emerald-800" onClick={() => setStep(step === 'review' ? 'delivery' : 'cart')}>Back</button>}<button className={`rounded-xl bg-emerald-800 p-3 font-bold text-white disabled:opacity-50 ${step === 'cart' ? 'col-span-2' : ''}`} disabled={placing || (step === 'delivery' && !completeDelivery)} onClick={() => step === 'cart' ? setStep('delivery') : step === 'delivery' ? setStep('review') : placeOrder()}>{placing ? 'Placing order…' : step === 'cart' ? 'Proceed to checkout' : step === 'delivery' ? 'Review order' : 'Place order'}</button></div></div>}
  </aside></div>
}
const checkoutInput='w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-emerald-600'
function CheckoutField({label,children}){return <label className="grid gap-2 text-sm font-bold text-slate-700">{label}{children}</label>}
function Review({title,children}){return <section className="grid gap-3 rounded-2xl border border-slate-200 p-5"><h3 className="font-extrabold">{title}</h3>{children}</section>}

function BuyerOrders({ buyer, onClose }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(null)
  useEffect(() => { getOrders({ buyerId: buyer.id }).then((data) => setOrders(data.orders)).catch((requestError) => setError(requestError.message)).finally(() => setLoading(false)) }, [buyer.id])

  return <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <aside className="ml-auto flex h-full w-full max-w-2xl flex-col bg-[#f7f9f8] shadow-2xl">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-6"><div><h2 className="text-2xl font-extrabold">My Orders</h2><p className="mt-0.5 text-sm text-slate-500">{orders.length} {orders.length === 1 ? 'order' : 'orders'}</p></div><button className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-xl hover:bg-slate-200" onClick={onClose}>×</button></header>
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {loading && <div className="grid gap-3">{[1,2,3].map((item) => <div className="h-36 animate-pulse rounded-xl bg-slate-200" key={item}/>)}</div>}
        {error && <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p>}
        {!loading && !orders.length && <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center"><h3 className="font-extrabold">No orders yet</h3><p className="mt-1 text-sm text-slate-500">Your purchases will appear here.</p></div>}
        <div className="grid gap-3">{orders.map((order) => <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white" key={order._id}>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3 text-xs sm:px-5"><span><span className="text-slate-400">Order </span><b>#{order._id.slice(-8).toUpperCase()}</b></span><span className="text-slate-500">{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
          <div className="p-4 sm:p-5">
            <div className="flex items-center gap-4">{order.items[0]?.imageUrl ? <img className="h-16 w-16 shrink-0 rounded-xl border border-slate-100 object-cover" src={`${ASSET_BASE_URL}${order.items[0].imageUrl}`} alt=""/> : <div className="h-16 w-16 shrink-0 rounded-xl bg-slate-100"/>}<div className="min-w-0 flex-1"><h3 className="truncate font-extrabold">{order.items[0]?.name}{order.items.length > 1 ? ` +${order.items.length - 1} more` : ''}</h3><p className="mt-1 text-sm text-slate-500">{order.items.reduce((sum, item) => sum + item.quantity, 0)} item(s) · Cash on Delivery</p></div><div className="text-right"><strong className="block text-lg text-emerald-900">₹{order.total.toLocaleString('en-IN')}</strong><span className={`mt-1 inline-block rounded-full px-2.5 py-1 text-[10px] font-extrabold capitalize ${order.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'}`}>{order.status}</span></div></div>
            <CompactProgress status={order.status} reason={order.cancellationReason}/>
            <button className="mt-4 w-full border-t border-slate-100 pt-3 text-sm font-bold text-emerald-700" type="button" onClick={() => setExpanded(expanded === order._id ? null : order._id)}>{expanded === order._id ? 'Hide details' : 'View order details'} <span>{expanded === order._id ? '↑' : '↓'}</span></button>
            {expanded === order._id && <div className="mt-3 grid gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2"><div><b className="text-xs text-slate-400 uppercase">Delivery</b><p className="mt-1 leading-6">{order.recipientName}<br/>{order.deliveryAddress} – {order.pincode}<br/>{order.phone}</p></div><div><b className="text-xs text-slate-400 uppercase">Items</b>{order.items.map((item) => <p className="mt-1 flex justify-between gap-2" key={item.productId}><span>{item.name} × {item.quantity}</span><b>₹{(item.price*item.quantity).toLocaleString('en-IN')}</b></p>)}</div></div>}
          </div>
        </article>)}</div>
      </div>
    </aside>
  </div>
}

function CompactProgress({ status, reason }) {
  if (status === 'cancelled') return <div className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700"><b>Order cancelled</b>{reason && <p className="mt-1 leading-5">Reason: {reason}</p>}</div>
  const steps=['placed','confirmed','shipped','delivered'], current=steps.indexOf(status)
  return <div className="mt-4"><div className="h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{width:`${((current+1)/steps.length)*100}%`}}/></div><div className="mt-1.5 flex justify-between text-[10px] font-bold text-slate-400"><span>Placed</span><span>Confirmed</span><span>Shipped</span><span>Delivered</span></div></div>
}
export default BuyerMarketplace
