import {
  AfterViewInit,
  Component,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
  ViewChild,
  ChangeDetectionStrategy,
} from '@angular/core';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { TipoVehiculoPipe } from '../../pipes/tipoVehiculo.pipe';
import {
  MatSort,
  MatSortable,
  MatSortModule,
  Sort,
} from '@angular/material/sort';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import writeXlsxFile, { type Cell, type Row } from 'write-excel-file/browser';
import { ColumnaNombrePipe } from '../../pipes/columna-nombre.pipe';

@Component({
  selector: 'components-table',
  imports: [
    MatTableModule,
    TipoVehiculoPipe,
    MatSortModule,
    MatInputModule,
    MatIconModule,
    MatSelectModule,
    ColumnaNombrePipe,
  ],
  templateUrl: './table.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './table.component.css',
})
export class TableComponent implements OnInit, AfterViewInit, OnChanges {
  @Input() data!: any[];
  @Input() columnas!: string[];

  dataSource!: MatTableDataSource<any>;
  @ViewChild(MatSort) sort!: MatSort;

  filtros: { [key: string]: string } = {};

  constructor() {}

  filtrosVisibles = false;

  toggleFiltros() {
    this.filtrosVisibles = !this.filtrosVisibles;
    if (!this.filtrosVisibles) {
      this.filtros = {};
      this.dataSource.filter = '';
    }
  }

  limpiarFiltros() {
    this.filtros = {};
    this.dataSource.filter = '';
  }

  ngOnInit(): void {
    if (this.data) this.dataSource = new MatTableDataSource(this.data);
  }

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data'] && this.data) {
      this.data.sort((a, b) => b.id - a.id); //ORDENA LOS DATOS POR ID DE FORMA DESCENDENTE

      this.dataSource = new MatTableDataSource(this.data);
      this.dataSource.data = this.data;
      this.dataSource.filterPredicate = this.customFilterPredicate();

      if (this.sort) {
        // ORDEN INICIAL
        this.sort.sort({ id: 'id', start: 'desc' } as MatSortable);
        this.dataSource.sort = this.sort;
      }
    }
  }

  applyFilter(columna: string, event: Event) {
    const filterValue = (event.target as HTMLInputElement).value
      .trim()
      .toLowerCase();
    this.filtros[columna] = filterValue; // Guarda el filtro en la columna específica
    this.dataSource.filter = JSON.stringify(this.filtros); //Convierte el json en string (previamente realiza el customFilterPredicate)
  }

  customFilterPredicate() {
    return (data: any, filter: string): boolean => {
      const filters = JSON.parse(filter); //Pasa de string a JSON el array de los filtros
      return Object.keys(filters).every((columna) => {
        //columnas en las que buscamos (iteración por cada columna escrita)
        const searchValue = filters[columna].toLowerCase(); //valor escrito con el que buscamos en esa columna
        return data[columna]?.toString().toLowerCase().includes(searchValue); //devuelve los valores con dicho searchValue
      });
    };
  }

  async downloadExcel(): Promise<void> {
    const datos = this.dataSource.data;
    // Cabecera: todas las claves que aparecen en los datos, en orden de aparición
    const columnas = [...new Set(datos.flatMap((fila) => Object.keys(fila ?? {})))];

    const aCelda = (valor: unknown): Cell => {
      if (valor === null || valor === undefined) return null;
      if (['string', 'number', 'boolean'].includes(typeof valor) || valor instanceof Date) {
        return valor as Cell;
      }
      return JSON.stringify(valor);
    };

    const filas: Row[] = [
      columnas,
      ...datos.map((fila) => columnas.map((columna) => aCelda(fila?.[columna]))),
    ];

    // Generar y descargar archivo
    await writeXlsxFile(filas, { sheet: 'Datos' }).toFile('Tabla.xlsx');
  }
}
