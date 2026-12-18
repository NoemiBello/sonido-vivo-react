
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { crearPedido } from "../services/pedidosService";
import { buscarUsuarioPorCorreo } from "../services/usuariosService";
import { leerSesion } from "../utils/storage";

function Checkout({ carrito, setCarrito }) {
    const navigate = useNavigate();
    const [tipoEntrega, setTipoEntrega] = useState("");
    const [error, setError] = useState("");
    const [enviando, setEnviando] = useState(false);

    async function confirmarCompra(evento) {
        evento.preventDefault();

        if (carrito.length === 0) {
            alert(
                "Debes agregar productos al carrito antes de comprar."
            );
            return;
        }

        const datos = new FormData(evento.currentTarget);

        const pedido = {
            nombre: datos.get("nombre"),
            correo: datos.get("correo"),
            tipoEntrega:
                tipoEntrega === "despacho"
                    ? "Despacho"
                    : "Retiro en tienda",
            direccion:
                tipoEntrega === "despacho"
                    ? datos.get("direccion")
                    : "",
            productos: carrito.map((producto) => ({
                productoId: producto.id,
                nombre: producto.nombre,
                cantidad: producto.cantidad,
                precio: producto.precio,
            })),
            total,
        };

        setError("");
        setEnviando(true);

        try {
            const usuario = await buscarUsuarioPorCorreo(
                leerSesion().correo,
            );

            if (!usuario) {
                throw new Error(
                    "Completa tus datos en el perfil antes de comprar.",
                );
            }

            // El backend calcula los precios y descuenta el stock.
            const creado = await crearPedido({
                usuarioId: usuario.id,
                nombreCliente: pedido.nombre,
                direccionEntrega:
                    pedido.direccion || "Retiro en tienda",
                detalles: pedido.productos.map((producto) => ({
                    productoId: producto.productoId,
                    cantidad: producto.cantidad,
                })),
            });

            setCarrito([]);

            navigate("/compra-exitosa", {
                state: { pedido: { ...pedido, total: creado.total } },
            });
        } catch (e) {
            setError(e.message);
        } finally {
            setEnviando(false);
        }
    }

    const total = carrito.reduce(
        (acumulado, producto) =>
            acumulado + producto.precio * producto.cantidad,
        0
    );

    return (
        <main className="sv-pagina container py-4">
            <h1 className="mb-4">Finalizar compra</h1>

            <div className="row g-4">
                {/* Formulario del comprador */}
                <section className="col-12 col-lg-7">
                    <div className="card p-4 tarjeta-checkout h-100">
                        <h2 className="h4 mb-4">
                            Datos del comprador
                        </h2>

                        <form onSubmit={confirmarCompra}>
                            <div className="mb-3">
                                <label
                                    htmlFor="nombre"
                                    className="form-label"
                                >
                                    Nombre completo
                                </label>

                                <input
                                    type="text"
                                    className="form-control"
                                    id="nombre"
                                    name="nombre"
                                    minLength={3}
                                    maxLength={80}
                                    pattern="[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+"
                                    title="Ingresa tu nombre usando solo letras y espacios."
                                    required 
                                />
                            </div>

                            <div className="mb-3">
                                <label
                                    htmlFor="correo"
                                    className="form-label"
                                >
                                    Correo electrónico
                                </label>

                                <input
                                    type="email"
                                    className="form-control"
                                    id="correo"
                                    name="correo"
                                    required
                                />
                            </div>

                            <div className="mb-3">
                                <label
                                    htmlFor="tipoEntrega"
                                    className="form-label"
                                >
                                    Tipo de entrega
                                </label>

                                <select
                                    className="form-select"
                                    id="tipoEntrega"
                                    name="tipoEntrega"
                                    value={tipoEntrega}
                                    onChange={(e) =>
                                        setTipoEntrega(e.target.value)
                                    }
                                    required
                                >
                                    <option value="">
                                        Selecciona una opción
                                    </option>

                                    <option value="despacho">
                                        Despacho a domicilio
                                    </option>

                                    <option value="retiro">
                                        Retiro en tienda
                                    </option>
                                </select>
                            </div>

                            {tipoEntrega === "despacho" && (
                                <div className="mb-3">
                                    <label
                                        htmlFor="direccion"
                                        className="form-label"
                                    >
                                        Dirección de entrega
                                    </label>

                                    <input
                                        type="text"
                                        className="form-control"
                                        id="direccion"
                                        name="direccion"
                                        minLength={8}
                                        required
                                    />
                                </div>
                            )}

                            {error && (
                                <p className="alert alert-danger mt-3" role="alert">
                                    {error}
                                </p>
                            )}

                            <button
                                type="submit"
                                className="btn boton w-100 mt-3"
                                disabled={enviando}
                            >
                                {enviando ? "Enviando..." : "Confirmar compra"}
                            </button>

                            <button
                                type="button"
                                className="btn btn-outline-danger w-100 mt-3"
                                onClick={() =>
                                    navigate("/compra-fallida")
                                }
                            >
                                Simular compra fallida
                            </button>
                        </form>
                    </div>
                </section>

                {/* Resumen del pedido */}
                <aside className="col-12 col-lg-5">
                    <div className="card p-4 tarjeta-checkout">
                        <h2 className="h4 mb-4">
                            Resumen del pedido
                        </h2>

                        {carrito.map((producto) => (
                            <div
                                key={producto.id}
                                className="d-flex justify-content-between align-items-start gap-3 mb-3"
                            >
                                <span>
                                    {producto.nombre} × {producto.cantidad}
                                </span>

                                <strong className="text-nowrap">
                                    $
                                    {(
                                        producto.precio *
                                        producto.cantidad
                                    ).toLocaleString("es-CL")}
                                </strong>
                            </div>
                        ))}

                        <hr />

                        <div className="d-flex justify-content-between gap-3">
                            <h3 className="h5 mb-0">Total</h3>

                            <strong className="precio">
                                ${total.toLocaleString("es-CL")}
                            </strong>
                        </div>
                    </div>
                </aside>
            </div>
        </main>
    );
}

export default Checkout;
