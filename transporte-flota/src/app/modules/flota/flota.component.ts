import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Observable, combineLatest, BehaviorSubject, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { FlotaService } from '../../core/services/flota.service';
import { VehiculoService } from '../../services/vehiculo.service';
import { ConductorService } from '../../services/conductor.service';
import { ArchivoService } from '../../services/archivo.service';
import { SupabaseStorageService } from '../../services/supabase-storage.service';
import { DependenciaService, Dependencia } from '../../services/dependencia.service';
import { ModalService } from '../../core/services/modal.service';
import { Vehiculo, Conductor, FotosFichaTecnica } from '../../core/models/fleet.models';


@Component({
  selector: 'app-flota',
  templateUrl: './flota.component.html',
  styleUrls: ['./flota.component.scss']
})
export class FlotaComponent implements OnInit {

onFiltroVinChange(valor: string): void {
  this.filtroVin = (valor || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 17);
}

onFiltroPlacaChange(valor: string): void {
  this.filtroPlaca = (valor || '')
    .replace(/[^a-zA-Z0-9]/g, '')   // quita espacios, tildes, símbolos, guiones
    .toUpperCase()                   // fuerza mayúsculas
    .slice(0, 7);  } 

  sidebarAbierto = false;

  listaDependencias: Dependencia[] = [];
filtroVin: any;
  
  get originUrl(): string {
    return window.location.origin;
  }

  // ==========================================
  // ESTADOS Y PROPIEDADES DEL COMPONENTE
  // ==========================================
  mostrarRegistro: boolean = false;
  
  // Vista Previa de Impresión
  previewMode: 'FICHA' | 'QR' = 'FICHA';
  previewTitle: string = '';
  guardandoVehiculo: boolean = false;
  mostrarCarrusel: boolean = false;
  vehiculoSeleccionado: Vehiculo | null = null;
  imagenesCargadas: { [key: string]: boolean } = {};
  modoImpresion: 'FICHA' | 'QR' | 'NADA' = 'NADA';
  
  // Gestión de Galería/Carrusel (Se mantiene para ver fotos en la ficha)
  fotosCarrusel: string[] = [];
  indiceFotoActual: number = 0;

  // Carga de Archivos
  fotoPerfilVehiculo: File | null = null;
  fotosEstructuradasArchivos: { [key: string]: File } = {};

  // Arrays Dinámicos para Selects
  anios: number[] = Array.from({ length: 2026 - 1980 + 1 }, (_, i) => 2026 - i);
  cargasKg: number[] = [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000, 6000, 7000, 8000];

  // Modelo de Formulario
  nuevoVehiculo: Partial<Vehiculo> = this.inicializarFormulario();

  prefijoTelefono: string = '0414';
  numeroTelefono: string = '';

  private vehiculosSubject = new BehaviorSubject<Vehiculo[]>([]);
  public vehiculos$: Observable<Vehiculo[]> = this.vehiculosSubject.asObservable();
  
  currentPage: number = 0;
  totalPages: number = 1;
  pageSize: number = 10;
  totalElements: number = 0;

  private conductoresSubject = new BehaviorSubject<Conductor[]>([]);
  public conductores$: Observable<Conductor[]> = this.conductoresSubject.asObservable();

  filtroTexto$ = new BehaviorSubject<string>('');
  filtroEstado$ = new BehaviorSubject<string>('TODOS');
  vehiculosFiltrados$!: Observable<Vehiculo[]>;

  constructor(
    public flotaService: FlotaService, 
    private vehiculoService: VehiculoService,
    private conductorService: ConductorService,
    private dependenciaService: DependenciaService,
    private archivoService: ArchivoService,
    private supabaseStorage: SupabaseStorageService,
    private modalService: ModalService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.cargarDatosBackend();
    this.cargarDependencias();

    this.vehiculosFiltrados$ = combineLatest([
      this.vehiculos$,
      this.filtroTexto$,
      this.filtroEstado$
    ]).pipe(
      map(([vehiculos, texto, estado]) => {
        let resultado = vehiculos;
        if (estado !== 'TODOS') {
          resultado = resultado.filter(v => v.estado === estado);
        }
        if (texto) {
          const term = texto.toLowerCase();
          resultado = resultado.filter(v => 
            (v.placa && v.placa.toLowerCase().includes(term)) ||
            (v.marcaModelo && v.marcaModelo.toLowerCase().includes(term)) ||
            (v.identificador && v.identificador.toLowerCase().includes(term))
          );
        }
        return resultado;
      })
    );
  }

  cargarDependencias(): void {
    this.dependenciaService.obtenerDependencias().subscribe({
      next: (data) => {
        this.listaDependencias = data.content || data;
      },
      error: (err) => console.error('Error al cargar dependencias', err)
    });
  }

  cargandoVehiculos = false;
  cargandoConductores = false;

  filtroPlaca: string = '';
  filtroConductor: string = '';

  buscarFlotaManual(): void {
    this.currentPage = 0;
    this.cargarDatosBackend();
  }

  limpiarFiltrosFlota(): void {
    this.filtroPlaca = '';
    this.filtroVin = '';
    this.buscarFlotaManual();
  }

  // --- MÉTODOS HTTP (CONEXIÓN A SPRING BOOT) ---
  cargarDatosBackend(): void {
    this.cargandoVehiculos = true;
    this.vehiculoService.obtenerVehiculos(this.currentPage, this.pageSize, this.filtroPlaca, this.filtroVin).subscribe({
      next: (res) => {
        this.totalPages = res.totalPages;
        this.totalElements = res.totalElements;
        const data = res.content || res;
        this.vehiculosSubject.next(data);
        this.cargandoVehiculos = false;
      },
      error: (err) => {
        console.error('Error al cargar vehículos', err);
        this.cargandoVehiculos = false;
      }
    });

    this.cargandoConductores = true;
    this.conductorService.obtenerConductores().subscribe({
      next: (res) => {
        const data = res.content || res;
        this.conductoresSubject.next(data);
        this.cargandoConductores = false;
      },
      error: (err) => {
        console.error('Error al cargar conductores', err);
        this.cargandoConductores = false;
      }
    });
  }

  // ==========================================
  // LÓGICA Y VALIDACIONES DE FORMULARIO
  // ==========================================

  private inicializarFormulario(): Partial<Vehiculo> {
    return {
      placa: '',
      tipoVehiculo: '',
      tipoTransmision: '',
      identificador: '',
      marca: '',
      modelo: '',
      marcaModelo: '',
      anio: undefined,
      color: '',
      vin: '',
      numeroBien: '',
      dependencia: '',
      capacidadCarga: undefined,
      kilometraje: undefined,
      estado: 'OPERATIVO',
      observaciones: '',
      fotosEstructuradas: {}
    };
  }

  async guardarVehiculo() {
    if (!this.nuevoVehiculo.placa || !this.nuevoVehiculo.identificador) {
      this.modalService.showAlert('Por favor, completa los datos básicos.', 'Atención', 'warning');
      return;
    }

    if (!this.fotoPerfilVehiculo) {
      this.modalService.showAlert('Debes adjuntar la foto de perfil.', 'Atención', 'warning');
      return;
    }

    this.guardandoVehiculo = true;
    try {
      // 1. Preparar subida de Foto de Perfil (con compresión)
      const perfilComprimido = await this.compressImage(this.fotoPerfilVehiculo);
      const perfilPromise = this.supabaseStorage.uploadFile(
        perfilComprimido,
        'flota_archivos',
        'vehiculos/perfiles',
        `perfil_${this.nuevoVehiculo.placa}`
      );

      // 2. Preparar subidas de Fotos Estructuradas (6 vistas)
      const llaves = Object.keys(this.fotosEstructuradasArchivos);
      const subidasPromises = llaves.map(async llave => {
        const archivo = this.fotosEstructuradasArchivos[llave];
        if (archivo) {
          const archivoComprimido = await this.compressImage(archivo);
          return this.supabaseStorage.uploadFile(
            archivoComprimido,
            'flota_archivos',
            'vehiculos/ficha_tecnica',
            `${llave}_${this.nuevoVehiculo.placa}`
          ).then(url => ({ llave, url }));
        }
        return Promise.resolve(null);
      });

      // Ejecutar TODAS las subidas en paralelo para máxima velocidad
      const [urlPerfil, resultadosEstructuradas] = await Promise.all([
        perfilPromise,
        Promise.all(subidasPromises)
      ]);

      const urlsEstructuradas: FotosFichaTecnica = {};
      resultadosEstructuradas.forEach(res => {
        if (res) {
          urlsEstructuradas[res.llave as keyof FotosFichaTecnica] = res.url;
        }
      });

      // 3. Construir Payload
      
      const payload = {
        ...this.nuevoVehiculo,
        urlFotoPerfil: urlPerfil,
        fotosEstructuradas: urlsEstructuradas,
        fotos: Object.values(urlsEstructuradas).filter(url => url !== undefined),
        capacidadCarga: this.nuevoVehiculo.capacidadCarga ? Number(this.nuevoVehiculo.capacidadCarga) : undefined
      };

      // 4. Guardar en Backend
      this.vehiculoService.crearVehiculo(payload as any).subscribe({
        next: (vehiculoDb) => {
          this.modalService.showAlert(`¡Vehículo ${vehiculoDb.placa} registrado con éxito!`, 'Éxito', 'success');
          this.cargarDatosBackend();
          this.alternarRegistro();
          this.resetearFormulario();
          this.guardandoVehiculo = false;
        },
        error: (err) => {
          console.error('Error guardando en BD', err);
          let mensajeError = 'Ocurrió un error al intentar guardar el vehículo.';
          
          if (err.error && err.error.error) {
            mensajeError = err.error.error;
          } else if (err.status === 400 && typeof err.error === 'string') {
            try {
              const parsed = JSON.parse(err.error);
              if (parsed.error) mensajeError = parsed.error;
            } catch (e) { }
          }
          
          this.modalService.showAlert(mensajeError, 'Error', 'error');
          this.guardandoVehiculo = false;
        }
      });
    } catch (error) {
      console.error('Error subiendo imágenes a Supabase', error);
      this.modalService.showAlert('Error subiendo las imágenes. Por favor, intenta de nuevo.', 'Error', 'error');
      this.guardandoVehiculo = false;
    }
  }

  async eliminar(id?: number): Promise<void> {
    if (!id) return;
    const isConfirmed = await this.modalService.showConfirm('¿Eliminar definitivamente esta unidad de la base de datos?', 'Confirmar Eliminación');
    if (isConfirmed) {
      this.vehiculoService.eliminarVehiculo(id).subscribe({
        next: () => {
          this.modalService.showAlert('Vehículo eliminado', 'Éxito', 'success');
          this.cargarDatosBackend(); 
        },
        error: (err) => console.error('Error al eliminar', err)
      });
    }
  }

  // Obtener ícono dinámico según el tipo de vehículo
  getIconoVehiculo(): string {
    return this.getIconoPorTipo(this.vehiculoSeleccionado?.tipoVehiculo || '');
  }

  getIconoPorTipo(tipoVehiculo: string): string {
    if (!tipoVehiculo) return 'bi-car-front';
    const tipo = tipoVehiculo.toLowerCase();
    if (tipo.includes('moto')) return 'bi-bicycle';
    if (tipo.includes('camión') || tipo.includes('camion')) return 'bi-truck';
    if (tipo.includes('camioneta') || tipo.includes('suv')) return 'bi-truck-front';
    if (tipo.includes('maquinaria')) return 'bi-cone-striped';
    return 'bi-car-front';
  }

  // --- MÉTODOS DE UTILIDAD Y UI ---
  resetearFormulario(): void {
    this.nuevoVehiculo = this.inicializarFormulario();
    this.prefijoTelefono = '0414';
    this.numeroTelefono = '';
  }

  aplicarFiltroBuscador(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.filtroTexto$.next(input.value);
  }

  filtrarPorEstado(estado: string): void {
    this.filtroEstado$.next(estado);
  }

  obtenerNombreConductor(id?: number | null, conductoresRes?: any): string {
    if (!id || !conductoresRes) return 'Sin Asignar';
    const conductoresData = conductoresRes.content || conductoresRes || [];
    const conductoresArray = Array.isArray(conductoresData) ? conductoresData : [];
    const c = conductoresArray.find(item => item.id === id);
    return c ? `${c.nombre}` : 'Sin Asignar';
  }

  obtenerDetallesConductor(id?: number | null, conductoresRes?: any): Conductor | null {
    if (!id || !conductoresRes) return null;
    const conductoresData = conductoresRes.content || conductoresRes || [];
    const conductoresArray = Array.isArray(conductoresData) ? conductoresData : [];
    return conductoresArray.find(item => item.id === id) || null;
  }

  alternarRegistro(): void {
    this.mostrarRegistro = !this.mostrarRegistro;
    this.fotosEstructuradasArchivos = {};
    this.fotoPerfilVehiculo = null;
    if (!this.mostrarRegistro) {
      this.resetearFormulario();
    }
    
    // Test for runtime template crash
    try {
      this.cdr.detectChanges();
    } catch (e: any) {
      console.error('Crash in template!', e);
      alert('Error en el formulario: ' + e.message);
    }
  }

  validarAlfanumerico(event: Event, campo: keyof Vehiculo): void {
    const input = event.target as HTMLInputElement;
    const valorLimpio = input.value.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase();
    input.value = valorLimpio;
    if (this.nuevoVehiculo) (this.nuevoVehiculo as any)[campo] = valorLimpio;
  }

  validarSoloNumeros(event: Event, campo: keyof Vehiculo): void {
    const input = event.target as HTMLInputElement;
    const valorLimpio = input.value.replace(/[^0-9]/g, '');
    input.value = valorLimpio;
    if (this.nuevoVehiculo) (this.nuevoVehiculo as any)[campo] = valorLimpio;
  }

  soloNumeros(event: KeyboardEvent): boolean {
    const charCode = event.which ? event.which : event.keyCode;
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      return false;
    }
    return true;
  }
  
validarKilometraje(event: Event): void {
  const input = event.target as HTMLInputElement;
  let valor = parseInt(input.value, 10);

  if (isNaN(valor) || valor < 0) {
    this.nuevoVehiculo.kilometraje = undefined;
    input.value = '';
  } else if (valor > 1000000) {              // ← ✅
    this.nuevoVehiculo.kilometraje = 1000000;
    input.value = '1000000';
  } else {
    this.nuevoVehiculo.kilometraje = valor;
  }
}

  // ==========================================
  // MANEJO DE ARCHIVOS (Ficha Técnica)
  // ==========================================

  cargarFotoPerfil(event: any): void {
    if (event.target.files && event.target.files.length > 0) {
      this.fotoPerfilVehiculo = event.target.files[0];
    }
  }

  cargarFotoEspecifica(event: Event, llave: keyof FotosFichaTecnica): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      // Guardar el File original para enviarlo a Supabase
      this.fotosEstructuradasArchivos[llave] = file;

      // Crear preview en base64 para la UI
      const reader = new FileReader();
      reader.onload = (e: any) => {
        if (!this.nuevoVehiculo.fotosEstructuradas) {
          this.nuevoVehiculo.fotosEstructuradas = {};
        }
        this.nuevoVehiculo.fotosEstructuradas[llave] = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  // ==========================================
  // COMPRESIÓN DE IMÁGENES
  // ==========================================
  
  private async compressImage(file: File): Promise<File> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (event: any) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 1200;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          canvas.toBlob((blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, { type: 'image/jpeg', lastModified: Date.now() });
              resolve(compressedFile);
            } else {
              resolve(file);
            }
          }, 'image/jpeg', 0.6); // 60% quality
        };
        img.onerror = () => resolve(file); // Fallback si hay error
        img.src = event.target.result;
      };
      reader.onerror = () => resolve(file);
      reader.readAsDataURL(file);
    });
  }

  // ==========================================
  // MODALES Y VISTA PREVIA
  // ==========================================

  abrirFicha(v: Vehiculo): void {
    this.vehiculoSeleccionado = v;
    this.imagenesCargadas = {};
  }

  cerrarFicha(): void {
    this.vehiculoSeleccionado = null;
  }

  abrirVistaPrevia(mode: 'FICHA' | 'QR'): void {
    this.previewMode = mode;
    this.previewTitle = mode === 'FICHA' ? 'Vista Previa: Ficha Técnica' : 'Vista Previa: QR Vehicular';
    
    // Usar Bootstrap Modal API para abrir el modal
    const modalElement = document.getElementById('previewPrintModal');
    if (modalElement) {
      // @ts-ignore
      const modal = new bootstrap.Modal(modalElement);
      modal.show();
    }
  }

  confirmarImpresion(): void {
    const sectionId = this.previewMode === 'FICHA' ? 'ficha-print-content' : 'qr-print-content';
    const printContents = document.getElementById(sectionId)?.innerHTML;
    if (printContents) {
      this.imprimirHtml(printContents, this.previewTitle);
    }
  }

  imprimirFicha(): void {
    this.abrirVistaPrevia('FICHA');
  }

  imprimirQR(): void {
    this.abrirVistaPrevia('QR');
  }

  private imprimirHtml(htmlContent: string, title: string): void {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`
        <html>
          <head>
            <title>${title}</title>
            <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
            <style>
              @media print {
                @page { size: A4 portrait; margin: 0; }
                body { 
                  padding: 1.5cm; /* Margen interno para que no pegue del borde */
                  background: white; 
                  color: black;
                  -webkit-print-color-adjust: exact; 
                  print-color-adjust: exact;
                }
                .custom-print-table { border-collapse: collapse; width: 100%; font-size: 11px; }
                .custom-print-table th, .custom-print-table td {
                  border: 2px solid #000 !important;
                  padding: 4px 6px !important;
                  vertical-align: middle !important;
                  line-height: 1.3 !important;
                  white-space: normal !important;
                }
                .custom-print-table .p-0 { padding: 0 !important; }
                .custom-print-table .p-1 { padding: 0.25rem !important; }
                .custom-print-table .p-2 { padding: 0.5rem !important; }
                .custom-print-table .text-center { text-align: center !important; }
                .custom-print-table .align-middle { vertical-align: middle !important; }
                .custom-print-table .border-top { border-top: 2px solid #000 !important; }
              }
              body { font-family: system-ui, -apple-system, sans-serif; background: white; }
            </style>
          </head>
          <body onload="setTimeout(() => { window.print(); setTimeout(() => { window.parent.document.body.removeChild(window.frameElement); }, 100); }, 500);">
            ${htmlContent}
          </body>
        </html>
      `);
      doc.close();
    }
  }

  abrirCarrusel(v: Vehiculo): void {
    const todasLasFotos: string[] = [];

    // Agregar foto principal
    if (v.urlFotoPerfil) {
      todasLasFotos.push(v.urlFotoPerfil);
    }

    // Agregar fotos estructuradas (Ficha Técnica) si existen
    if (v.fotosEstructuradas) {
      Object.values(v.fotosEstructuradas).forEach(fotoUrl => {
        if (fotoUrl && typeof fotoUrl === 'string' && fotoUrl.trim() !== '') {
          todasLasFotos.push(fotoUrl);
        }
      });
    }

    // Agregar fotos adicionales
    if (v.fotos && v.fotos.length > 0) {
      todasLasFotos.push(...v.fotos);
    }

    // Eliminar duplicados en caso de que urlFotoPerfil sea igual a alguna otra
    this.fotosCarrusel = Array.from(new Set(todasLasFotos));

    if (this.fotosCarrusel.length === 0) {
      this.fotosCarrusel = ['assets/placeholder.png']; // Imagen por defecto si no hay ninguna
    }

    this.indiceFotoActual = 0;
    this.imagenesCargadas = {};
    this.mostrarCarrusel = true;
  }

  cerrarCarrusel(): void {
    this.mostrarCarrusel = false;
  }

  siguienteFoto(): void {
    if (this.indiceFotoActual < this.fotosCarrusel.length - 1) {
      this.indiceFotoActual++;
    } else {
      this.indiceFotoActual = 0;
    }
    this.imagenesCargadas['carrusel'] = false;
  }

  anteriorFoto(): void {
    if (this.indiceFotoActual > 0) {
      this.indiceFotoActual--;
    } else {
      this.indiceFotoActual = this.fotosCarrusel.length - 1;
    }
    this.imagenesCargadas['carrusel'] = false;
  }

  seleccionarFoto(index: number): void {
    this.indiceFotoActual = index;
    this.imagenesCargadas['carrusel'] = false;
  }
  
  cambiarPagina(nuevaPagina: number): void {
    if (nuevaPagina >= 0 && nuevaPagina < this.totalPages && nuevaPagina !== this.currentPage) {
      this.currentPage = nuevaPagina;
      this.cargarDatosBackend();
    }
  }
}