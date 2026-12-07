import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { AuthInterceptor } from './services/auth.interceptor';
import { HtmlDecodeInterceptor } from './services/html-decode.interceptor';

import { AppComponent } from './app.component';
import { FlotaComponent } from './modules/flota/flota.component';
import { InspeccionComponent } from './modules/inspeccion/inspeccion.component';
import { ConductoresComponent } from './modules/conductores/conductores.component';
import { MantenimientoComponent } from './modules/mantenimiento/mantenimiento.component';
import { DocumentosComponent } from './modules/documentos/documentos.component';
import { FilterStatusPipe } from './shared/pipes/filter-status.pipe';
import { LoginComponent } from './modules/login/login.component';
import { AuditoriaComponent } from './modules/auditoria/auditoria.component';
import { OnlyNumbersDirective } from './shared/directives/only-numbers.directive';
import { AprobacionesComponent } from './modules/aprobaciones/aprobaciones.component';
import { PerfilComponent } from './modules/perfil/perfil.component';
import { EmpleadosComponent } from './modules/empleados/empleados.component';
import { ListadoAuditoriasComponent } from './modules/listado-auditorias/listado-auditorias.component';
import { ModalComponent } from './shared/components/modal/modal.component';
import { HistorialInspeccionesComponent } from './modules/historial-inspecciones/historial-inspecciones.component';
import { FichaPublicaComponent } from './modules/ficha-publica/ficha-publica.component';
import { EmptyStateComponent } from './shared/components/empty-state/empty-state.component';
import { PaginadorComponent } from './shared/components/paginador/paginador.component';
import { ConfigurarSeguridadComponent } from './modules/configurar-seguridad/configurar-seguridad.component';

@NgModule({
  declarations: [
    AppComponent,
    FlotaComponent,
    InspeccionComponent,
    ConductoresComponent,
    MantenimientoComponent,
    DocumentosComponent,
    FilterStatusPipe,
    LoginComponent,
    AuditoriaComponent,
    OnlyNumbersDirective,
    AprobacionesComponent,
    PerfilComponent,
    EmpleadosComponent,
    ListadoAuditoriasComponent,
    ModalComponent,
    HistorialInspeccionesComponent,
    FichaPublicaComponent,
    EmptyStateComponent,
    PaginadorComponent,
    ConfigurarSeguridadComponent
  ],
  imports: [
    BrowserModule,
    FormsModule,
    HttpClientModule
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: HtmlDecodeInterceptor, multi: true }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }