import Dexie from 'dexie';
import CryptoJS from 'crypto-js';

class StorageService {
  constructor() {
    this.db = new Dexie('ZeroShareFinance');
    this.db.version(1).stores({
      portfolios: '++id, name, createdAt',
      assets: '++id, portfolioId, ticker, category',
      transactions: '++id, assetId, date, type',
      dividends: '++id, assetId, date',
      assetHistory: '++id, ticker, deletedAt',
      settings: 'key'
    });
    this.encryptionKey = null;
  }

  async init(password) {
    this.encryptionKey = CryptoJS.PBKDF2(password, 'zeroshare-salt', {
      keySize: 256 / 32,
      iterations: 10000
    }).toString();
  }

  encrypt(data) {
    if (!this.encryptionKey) throw new Error('Encryption key not initialized');
    return CryptoJS.AES.encrypt(JSON.stringify(data), this.encryptionKey).toString();
  }

  decrypt(encryptedData) {
    if (!this.encryptionKey) throw new Error('Encryption key not initialized');
    const bytes = CryptoJS.AES.decrypt(encryptedData, this.encryptionKey);
    return JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
  }

  async saveEncrypted(table, data) {
    const encrypted = this.encrypt(data);
    return await this.db[table].add({ data: encrypted });
  }

  async getEncrypted(table, id) {
    const record = await this.db[table].get(id);
    return record ? this.decrypt(record.data) : null;
  }

  async getAllEncrypted(table) {
    const records = await this.db[table].toArray();
    return records.map(r => ({
      id: r.id,
      ...this.decrypt(r.data)
    }));
  }

  clearKey() {
    this.encryptionKey = null;
  }
}

export const storage = new StorageService();
