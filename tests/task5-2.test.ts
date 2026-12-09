import { afterEach, describe, expect, it, vi } from 'vitest';
import { initApp } from '../src/loading';
import type { AsyncState, BookSource } from '../src/loading';
import type { Book } from '../src/task1-types';
import { createTemporaryMessage } from '../src/temporary-message';

const book: Book = { id: 'b-1', title: 'Дюна', authors: ['Фрэнк Герберт'] };

describe('Асинхронная загрузка', () => {
  // Образец: проверка результата и взаимодействия с зависимостью.
  it('при успешной загрузке обращается к источнику один раз', async () => {
    const states: AsyncState<Book[]>[] = [];
    const source: BookSource = { load: vi.fn(async () => [book]) };

    await initApp(source, state => states.push(state));

    expect(source.load).toHaveBeenCalledTimes(1);
    expect(states).toEqual([
      { status: 'loading' },
      { status: 'success', data: [book] },
    ]);
  });

  // Задание 1: добавьте самостоятельный тест по требованиям README.
  it('не повторяет запрос автоматически и загружает книги при повторном запуске', async () => {
    const states: AsyncState<Book[]>[] = [];
    const load = vi.fn<() => Promise<Book[]>>()
      .mockRejectedValueOnce(new Error('Источник недоступен'))
      .mockResolvedValueOnce([book]);
    const source: BookSource = { load };

    await expect(initApp(source, state => states.push(state))).resolves.toBeUndefined();

    expect(load).toHaveBeenCalledTimes(1);
    expect(states).toEqual([
      { status: 'loading' },
      { status: 'error', message: 'Сбой сети. Не удалось загрузить книги.' },
    ]);

    await expect(initApp(source, state => states.push(state))).resolves.toBeUndefined();

    expect(load).toHaveBeenCalledTimes(2);
    expect(states).toEqual([
      { status: 'loading' },
      { status: 'error', message: 'Сбой сети. Не удалось загрузить книги.' },
      { status: 'loading' },
      { status: 'success', data: [book] },
    ]);
  });
});

describe('Временное сообщение', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // Образец: синхронный обработчик таймера, виртуальное время.
  it('показывает сообщение сразу и очищает его через заданный интервал', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1000, text => texts.push(text));

    message.show(new Error('Ошибка A'));
    expect(texts).toEqual(['Ошибка A']);

    vi.advanceTimersByTime(1000);
    expect(texts).toEqual(['Ошибка A', '']);
  });

  // Задание 2: добавьте собственные тесты, руководствуясь контрактом README.
  // Не меняйте тесты-образцы. Сначала запускайте свои тесты на исходном модуле.
  it('Т2: не очищает сообщение до истечения интервала и очищает ровно на границе', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(3000, text => texts.push(text));

    message.show(new Error('Ошибка сохранения'));
    vi.advanceTimersByTime(2999);
    expect(texts).toEqual(['Ошибка сохранения']);

    vi.advanceTimersByTime(1);
    expect(texts).toEqual(['Ошибка сохранения', '']);
  });

  it('Т3: при повторном показе даёт новому сообщению полный интервал', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(2000, text => texts.push(text));

    message.show(new Error('Первая'));
    vi.advanceTimersByTime(1200);

    message.show(new Error('Вторая'));
    expect(texts).toEqual(['Первая', 'Вторая']);

    vi.advanceTimersByTime(800);
    expect(texts).toEqual(['Первая', 'Вторая']);

    vi.advanceTimersByTime(1199);
    expect(texts).toEqual(['Первая', 'Вторая']);

    vi.advanceTimersByTime(1);
    expect(texts).toEqual(['Первая', 'Вторая', '']);
  });

  it('Т4: публикует «Неизвестная ошибка», если передан не Error', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1500, text => texts.push(text));

    message.show('что-то пошло не так');
    expect(texts).toEqual(['Неизвестная ошибка']);

    vi.advanceTimersByTime(1500);
    expect(texts).toEqual(['Неизвестная ошибка', '']);
  });

  it('Т5: clear() сразу очищает сообщение и отменяет старый таймер', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(2500, text => texts.push(text));

    message.show(new Error('Временная'));
    vi.advanceTimersByTime(1000);

    message.clear();
    expect(texts).toEqual(['Временная', '']);

    vi.advanceTimersByTime(2500);
    expect(texts).toEqual(['Временная', '']);
  });
});
